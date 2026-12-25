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
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/**
 * The rest timer outside the page: a countdown on the lock screen and an alarm when the rest is done.
 * AlarmManager starts the receiver even when Android has closed the app or the phone is asleep.
 */
object RestAlarm {
    private const val RUNNING = 1
    private const val ALERT = 2
    private const val GONE_AFTER = 15 * 60_000L

    /** Times are in epoch milliseconds. A max of 0 or no later than min means a single alarm. */
    fun schedule(c: Context, minAt: Long, maxAt: Long, next: String, sound: Boolean, vibrate: Boolean) {
        cancel(c)
        val now = System.currentTimeMillis()
        if (minAt > now) {
            setAlarm(c, 1, minAt, next, sound, vibrate)
            showRunning(c, minAt, next)
        }
        if (maxAt > minAt && maxAt > now) setAlarm(c, 2, maxAt, next, sound, vibrate)
    }

    fun cancel(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        for (level in 1..2) {
            val p = PendingIntent.getBroadcast(c, level, Intent(c, RestReceiver::class.java), PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE)
            if (p != null) { am.cancel(p); p.cancel() }
        }
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.cancel(RUNNING)
        nm.cancel(ALERT)
    }

    fun clearAlert(c: Context) = c.getSystemService(NotificationManager::class.java).cancel(ALERT)

    fun allowed(c: Context): Boolean {
        val nm = c.getSystemService(NotificationManager::class.java)
        return nm.areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
    }

    private fun setAlarm(c: Context, level: Int, at: Long, next: String, sound: Boolean, vibrate: Boolean) {
        val am = c.getSystemService(AlarmManager::class.java)
        val i = Intent(c, RestReceiver::class.java)
            .putExtra("level", level).putExtra("at", at).putExtra("next", next).putExtra("sound", sound).putExtra("vibrate", vibrate)
        val p = PendingIntent.getBroadcast(c, level, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        // setAlarmClock is the only kind that Android never delays or limits while the phone sleeps.
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setAlarmClock(AlarmManager.AlarmClockInfo(at, openApp(c)), p)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
    }

    private fun openApp(c: Context): PendingIntent =
        PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)

    private fun showRunning(c: Context, minAt: Long, next: String) {
        val nm = c.getSystemService(NotificationManager::class.java)
        val ch = NotificationChannel("rest_running", "Rest countdown", NotificationManager.IMPORTANCE_DEFAULT)
        ch.setSound(null, null)
        ch.enableVibration(false)
        ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        nm.createNotificationChannel(ch)
        nm.notify(RUNNING, base(c, "rest_running", "Rest", next)
            .setOngoing(true).setOnlyAlertOnce(true).setWhen(minAt).setShowWhen(true)
            .setUsesChronometer(true).setChronometerCountDown(true)
            .setTimeoutAfter(maxOf(1000L, minAt - System.currentTimeMillis() + 5000))
            .build())
    }

    fun fire(c: Context, level: Int, at: Long, next: String, sound: Boolean, vibrate: Boolean) {
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.cancel(RUNNING)
        if (MainActivity.visible) return
        // A channel's sound and vibration are fixed once it exists, so there is one channel per combination.
        val id = "rest_done_" + (if (sound) "s" else "") + (if (vibrate) "v" else "") + "_1"
        val name = "Rest is done" + when { sound && vibrate -> ""; sound -> " (sound only)"; vibrate -> " (vibration only)"; else -> " (silent)" }
        val ch = NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH)
        if (sound) {
            val attr = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
            ch.setSound(Uri.parse("android.resource://" + c.packageName + "/" + R.raw.rest_ready), attr)
        } else ch.setSound(null, null)
        ch.enableVibration(vibrate)
        if (vibrate) ch.vibrationPattern = longArrayOf(0, 300, 120, 300, 120, 300)
        ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        nm.createNotificationChannel(ch)
        nm.notify(ALERT, base(c, id, if (level == 1) "Ready for the next set" else "Rest is over", next)
            .setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true).setWhen(at).setShowWhen(true).setUsesChronometer(true)
            .setTimeoutAfter(GONE_AFTER)
            .build())
    }

    private fun base(c: Context, channel: String, title: String, next: String) =
        NotificationCompat.Builder(c, channel)
            .setSmallIcon(R.drawable.ic_stat).setColor(0xFF3BE3C8.toInt())
            .setContentTitle(title).setContentText(if (next.isEmpty()) null else "Next: $next")
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(openApp(c))
}

class RestReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) =
        RestAlarm.fire(c, i.getIntExtra("level", 1), i.getLongExtra("at", System.currentTimeMillis()), i.getStringExtra("next") ?: "",
            i.getBooleanExtra("sound", true), i.getBooleanExtra("vibrate", true))
}
