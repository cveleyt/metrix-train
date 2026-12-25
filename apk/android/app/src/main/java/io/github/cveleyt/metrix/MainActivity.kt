package io.github.cveleyt.metrix

import android.os.Bundle
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import com.getcapacitor.BridgeActivity
import com.getcapacitor.WebViewListener

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(MetrixPlugin::class.java)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // Android may stop the page's own process to free memory. Load the page again instead of closing the app.
        bridge?.addWebViewListener(object : WebViewListener() {
            override fun onRenderProcessGone(webView: WebView, detail: RenderProcessGoneDetail): Boolean {
                recreate()
                return true
            }
        })
    }

    override fun onResume() {
        super.onResume()
        visible = true
        RestAlarm.clearAlert(this)
    }

    override fun onPause() {
        visible = false
        super.onPause()
    }

    companion object {
        /** True while the app is on screen. The page beeps by itself then, so the alarm stays quiet. */
        @Volatile
        var visible = false
    }
}
