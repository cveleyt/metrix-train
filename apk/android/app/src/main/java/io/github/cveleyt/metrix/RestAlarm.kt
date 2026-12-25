package io.github.cveleyt.metrix

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.util.Log
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import java.time.Instant

/** One rest. endAt in epoch milliseconds. title is the set that comes next, text its exercise and weight, after what follows the last set. */
data class Rest(val endAt: Long, val title: String, val text: String, val after: String, val sound: Boolean, val vibrate: Boolean) {
    fun into(i: Intent): Intent = i.putExtra("endAt", endAt).putExtra("title", title).putExtra("text", text).putExtra("after", after).putExtra("sound", sound).putExtra("vibrate", vibrate)

    companion object {
        fun from(i: Intent) = Rest(i.getLongExtra("endAt", 0), i.getStringExtra("title") ?: "", i.getStringExtra("text") ?: "", i.getStringExtra("after") ?: "",
            i.getBooleanExtra("sound", true), i.getBooleanExtra("vibrate", true))
    }
}

/**
 * The rest timer outside the page. One notification: it counts down to the next set, then counts up while the set is on.
 * Nothing has to be tapped. AlarmManager starts the receiver even when Android has closed the app or the phone is asleep.
 */
object RestAlarm {
    private const val ID = 1
    private const val OLD_ALERT = 2
    private const val GONE_AFTER = 15 * 60_000L
    private const val QUIET = "rest_running"

    /** Safe to call again for the same rest: alarms are replaced and the notification is updated in place. */
    fun schedule(c: Context, r: Rest) {
        val now = System.currentTimeMillis()
        Buzz.MARKS.forEach { left ->
            val at = r.endAt - left * 1000L
            if (at > now && (left == 0 || r.vibrate)) setAlarm(c, left, at, r) else dropAlarm(c, left)
        }
        if (now - r.endAt < GONE_AFTER) show(c, r, r.endAt <= now, false)
    }

    fun cancel(c: Context) {
        Buzz.MARKS.forEach { dropAlarm(c, it) }
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.cancel(ID)
        nm.cancel(OLD_ALERT)
    }

    fun allowed(c: Context): Boolean {
        val nm = c.getSystemService(NotificationManager::class.java)
        return nm.areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
    }

    /** Android 16 and later can pin the countdown to the top of the lock screen and the status bar (Now Bar on a Samsung). */
    fun live(c: Context) = Build.VERSION.SDK_INT >= 36 && NotificationManagerCompat.from(c).canPostPromotedNotifications()

    private fun intent(c: Context, left: Int) = Intent(c, RestReceiver::class.java).putExtra("left", left)

    private fun setAlarm(c: Context, left: Int, at: Long, r: Rest) {
        val am = c.getSystemService(AlarmManager::class.java)
        val p = PendingIntent.getBroadcast(c, left, r.into(intent(c, left)), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        // setAlarmClock is the only kind that Android never delays or limits while the phone sleeps.
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setAlarmClock(AlarmManager.AlarmClockInfo(at, openApp(c)), p)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
    }

    private fun dropAlarm(c: Context, left: Int) {
        val p = PendingIntent.getBroadcast(c, left, intent(c, left), PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE) ?: return
        c.getSystemService(AlarmManager::class.java).cancel(p)
        p.cancel()
    }

    private fun openApp(c: Context): PendingIntent =
        PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)

    fun fire(c: Context, left: Int, r: Rest) {
        // On screen the page vibrates and beeps by itself.
        val here = MainActivity.visible
        val late = System.currentTimeMillis() - (r.endAt - left * 1000L)
        if (r.vibrate && !here && (left == 0 || late < 3000)) Buzz.mark(c, left)
        if (left == 0) show(c, r, true, r.sound && !here)
    }

    private fun quiet(c: Context): String {
        val ch = NotificationChannel(QUIET, "Rest countdown", NotificationManager.IMPORTANCE_DEFAULT)
        ch.setSound(null, null)
        ch.enableVibration(false)
        ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
        return QUIET
    }

    private fun loud(c: Context): String {
        val ch = NotificationChannel("rest_end", "Rest is over", NotificationManager.IMPORTANCE_HIGH)
        val attr = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
        ch.setSound(Uri.parse("android.resource://" + c.packageName + "/" + R.raw.rest_ready), attr)
        ch.enableVibration(false) // Buzz does it, so that silent mode cannot mute it
        ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(ch)
        // The channels of version 1.0 are not used anymore.
        nm.notificationChannels.filter { it.id.startsWith("rest_done_") }.forEach { nm.deleteNotificationChannel(it.id) }
        return ch.id
    }

    /** on: the rest is over and the set has started. */
    private fun show(c: Context, r: Rest, on: Boolean, sound: Boolean) {
        c.getSystemService(NotificationManager::class.java).notify(ID, (if (live(c)) pinned(c, r, on, sound) else null) ?: build(c, r, on, sound, false))
    }

    /** Null when this Android would not pin it: the first release of 16 has other rules. The large card is used then. */
    internal fun pinned(c: Context, r: Rest, on: Boolean, sound: Boolean): Notification? {
        if (Build.VERSION.SDK_INT < 36) return null
        return try { build(c, r, on, sound, true).takeIf { it.hasPromotableCharacteristics() } } catch (e: RuntimeException) { Log.w("MetriX", "pinned countdown refused", e); null }
    }

    internal fun build(c: Context, r: Rest, on: Boolean, sound: Boolean, live: Boolean): Notification {
        val title = if (r.title.isEmpty()) (if (on) "Rest is over" else "Rest") else (if (on) "Now: " else "Next: ") + r.title
        val n = NotificationCompat.Builder(c, if (sound) loud(c) else quiet(c))
            .setSmallIcon(R.drawable.ic_stat).setColor(0xFF3BE3C8.toInt())
            .setContentTitle(title).setContentText(r.text.ifEmpty { r.after }.ifEmpty { null })
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(openApp(c))
            .setCategory(if (on) NotificationCompat.CATEGORY_ALARM else NotificationCompat.CATEGORY_STOPWATCH)
            .setPriority(if (sound) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT)
            .setOngoing(true).setOnlyAlertOnce(!sound)
            .setWhen(r.endAt).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(!on)
            .setTimeoutAfter(maxOf(1000L, r.endAt + GONE_AFTER - System.currentTimeMillis()))
        if (live) pin(n, r, on) else card(c, n, title, r, on)
        return n.build()
    }

    private fun pin(n: NotificationCompat.Builder, r: Rest, on: Boolean) {
        n.setRequestPromotedOngoing(true)
        // One UI only pins notifications of other apps that carry this mark. Not documented by Samsung.
        n.addExtras(Bundle().apply { putBoolean("android.ongoingActivityNoti.automation", true) })
        if (Build.VERSION.SDK_INT >= 37) {
            val end = Instant.ofEpochMilli(r.endAt)
            val f = NotificationCompat.Metric.TimeDifference.FORMAT_CHRONOMETER
            val time = if (on) NotificationCompat.Metric.TimeDifference.forStopwatch(end, f) else NotificationCompat.Metric.TimeDifference.forTimer(end, f)
            n.setStyle(NotificationCompat.MetricStyle().addMetric(NotificationCompat.Metric(time, if (on) "Set" else "Rest")))
        } else n.setStyle(NotificationCompat.BigTextStyle().bigText(listOf(r.text, r.after).filter { it.isNotEmpty() }.joinToString("\n")))
    }

    private fun card(c: Context, n: NotificationCompat.Builder, title: String, r: Rest, on: Boolean) {
        val base = r.endAt - System.currentTimeMillis() + SystemClock.elapsedRealtime()
        fun fill(layout: Int) = RemoteViews(c.packageName, layout).apply {
            setChronometerCountDown(R.id.rest_time, !on)
            setChronometer(R.id.rest_time, base, null, true)
            setTextViewText(R.id.rest_title, title)
            setTextViewText(R.id.rest_text, r.text)
            setViewVisibility(R.id.rest_text, if (r.text.isEmpty()) View.GONE else View.VISIBLE)
            setTextViewText(R.id.rest_after, r.after)
            setViewVisibility(R.id.rest_after, if (r.after.isEmpty()) View.GONE else View.VISIBLE)
        }
        n.setStyle(NotificationCompat.DecoratedCustomViewStyle()).setShowWhen(false).setUsesChronometer(false)
            .setCustomContentView(fill(R.layout.rest_small)).setCustomBigContentView(fill(R.layout.rest_big)).setCustomHeadsUpContentView(fill(R.layout.rest_small))
    }
}

class RestReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = RestAlarm.fire(c, i.getIntExtra("left", 0), Rest.from(i))
}
