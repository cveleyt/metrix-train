package io.github.cveleyt.metrix

import android.Manifest
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Base64
import android.view.WindowManager
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import java.io.File
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/** Everything the page cannot do by itself. The page side is js-native.js. */
@CapacitorPlugin(name = "MetriX")
class MetrixPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var healthAsk: ActivityResultLauncher<Set<String>>
    private lateinit var notifyAsk: ActivityResultLauncher<String>
    private var healthCall: PluginCall? = null
    private var notifyCall: PluginCall? = null

    override fun load() {
        healthAsk = bridge.registerForActivityResult(PermissionController.createRequestPermissionResultContract()) {
            healthCall?.let { c -> healthCall = null; status(c) }
        }
        notifyAsk = bridge.registerForActivityResult(ActivityResultContracts.RequestPermission()) {
            notifyCall?.let { c -> notifyCall = null; status(c) }
        }
    }

    override fun handleOnDestroy() = scope.cancel()

    private fun work(call: PluginCall, block: suspend () -> Unit) {
        scope.launch {
            try { block() } catch (e: Exception) { call.reject(e.message ?: e.javaClass.simpleName, e) }
        }
    }

    /** What is allowed right now. health is false when Health Connect is missing on this phone. */
    @PluginMethod
    fun status(call: PluginCall) = work(call) {
        val got = Health.granted(context)
        val pkg = context.packageManager.getPackageInfo(context.packageName, 0)
        call.resolve(JSObject().put("version", pkg.versionName).put("health", Health.ok(context))
            .put("steps", Health.STEPS in got).put("sleep", Health.SLEEP in got).put("alarm", RestAlarm.allowed(context)).put("live", RestAlarm.live(context)).put("sdk", Build.VERSION.SDK_INT))
    }

    @PluginMethod
    fun askHealth(call: PluginCall) {
        if (!Health.ok(context)) { call.reject("Health Connect is not on this phone"); return }
        healthCall = call
        healthAsk.launch(setOf(Health.STEPS, Health.SLEEP))
    }

    @PluginMethod
    fun askAlarm(call: PluginCall) {
        if (Build.VERSION.SDK_INT < 33) { status(call); return }
        notifyCall = call
        notifyAsk.launch(Manifest.permission.POST_NOTIFICATIONS)
    }

    /** Android stops showing the question after two refusals. These pages are the way back. */
    @PluginMethod
    fun openSettings(call: PluginCall) {
        val i = if (call.getString("page") == "health") Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
        else Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
        try { activity.startActivity(i); call.resolve() } catch (e: Exception) { call.reject("Could not open settings", e) }
    }

    @PluginMethod
    fun health(call: PluginCall) = work(call) { call.resolve(Health.read(context, call.getInt("days", 7)!!)) }

    @PluginMethod
    fun rest(call: PluginCall) {
        val d = call.data
        val endAt = d.optLong("minAt")
        val next = d.optString("next").replaceFirstChar { it.uppercase() }
        if (endAt > 0) RestAlarm.schedule(context, Rest(endAt, d.optString("title").ifEmpty { next }, d.optString("text"), d.optString("after"), d.optBoolean("sound", true), d.optBoolean("vibrate", true)))
        else RestAlarm.cancel(context)
        call.resolve()
    }

    /** Vibration with a strength per step (0 to 255), which a page cannot do. t: milliseconds, starting with a pause. */
    @PluginMethod
    fun vibrate(call: PluginCall) {
        val t = call.data.optJSONArray("t")
        val a = call.data.optJSONArray("a")
        if (t == null || t.length() == 0) { call.reject("No pattern"); return }
        val times = LongArray(t.length()) { t.optLong(it).coerceIn(0, 5000) }
        Buzz.play(context, times, if (a != null && a.length() == t.length()) IntArray(a.length()) { a.optInt(it).coerceIn(0, 255) } else null)
        call.resolve()
    }

    @PluginMethod
    fun awake(call: PluginCall) {
        val on = call.getBoolean("on", false)!!
        activity.runOnUiThread {
            if (on) activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            call.resolve()
        }
    }

    /** Barcode camera from Google Play services. It needs no camera permission. An empty answer means he closed it. */
    @PluginMethod
    fun scan(call: PluginCall) {
        val opt = GmsBarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E)
            .enableAutoZoom().build()
        GmsBarcodeScanning.getClient(activity, opt).startScan()
            .addOnSuccessListener { call.resolve(JSObject().put("code", it.rawValue ?: "")) }
            .addOnCanceledListener { call.resolve(JSObject().put("code", "")) }
            .addOnFailureListener { call.reject(it.message ?: "Scanner failed", it) }
    }

    /** A web page inside an app cannot save files, so exports go through the Android share sheet. */
    @PluginMethod
    fun share(call: PluginCall) {
        try {
            val dir = File(context.cacheDir, "share")
            dir.deleteRecursively()
            dir.mkdirs()
            val name = (call.getString("name") ?: "metrix.txt").replace(Regex("[^A-Za-z0-9._-]"), "_")
            val mime = call.getString("mime") ?: "application/octet-stream"
            val f = File(dir, name)
            f.writeBytes(Base64.decode(call.getString("data") ?: "", Base64.DEFAULT))
            val uri: Uri = FileProvider.getUriForFile(context, context.packageName + ".fileprovider", f)
            val send = Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            send.clipData = ClipData.newRawUri(name, uri)
            activity.startActivity(Intent.createChooser(send, name))
            call.resolve()
        } catch (e: Exception) { call.reject(e.message ?: "Could not share", e) }
    }
}
