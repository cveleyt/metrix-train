package io.github.cveleyt.metrix

import android.app.AlarmManager
import android.app.Application
import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import android.widget.Chronometer
import android.widget.FrameLayout
import android.widget.TextView
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

/** Runs against the real Android code of each version. Plain Application, so the page and its plugins stay out of it. */
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class)
class RestAlarmTest {
    private val c: Context get() = RuntimeEnvironment.getApplication()
    private fun rest(sec: Int, vibrate: Boolean = true) = Rest(System.currentTimeMillis() + sec * 1000L, "Set 4 of 4", "Leg Press, 120 kg", "Last set. Then Leg Curl", true, vibrate)
    private fun alarms() = shadowOf(c.getSystemService(AlarmManager::class.java)).scheduledAlarms.size
    private fun shown() = shadowOf(c.getSystemService(NotificationManager::class.java)).allNotifications

    @Test @Config(sdk = [37]) fun androidAcceptsThePinnedForm() {
        for (on in listOf(false, true)) {
            val n = RestAlarm.pinned(c, rest(if (on) -5 else 90), on, false)!!
            assertTrue(n.extras.getBoolean("android.ongoingActivityNoti.automation"))
            assertEquals((if (on) "Now" else "Next") + ": Set 4 of 4", n.extras.getCharSequence(Notification.EXTRA_TITLE).toString())
        }
    }

    /** Android 36.0 and older: no pinned form, so the card is used. */
    @Test @Config(sdk = [34, 36]) fun olderAndroidGetsTheCard() = assertEquals(null, RestAlarm.pinned(c, rest(90), false, false))

    @Test @Config(sdk = [37]) fun android17CountsInLargeDigits() =
        assertTrue(RestAlarm.build(c, rest(90), false, false, true).extras.getString(Notification.EXTRA_TEMPLATE)!!.endsWith("MetricStyle"))

    @Test @Config(sdk = [26, 34, 36]) fun cardHasTheClockAndTheLines() {
        @Suppress("DEPRECATION") val v = RestAlarm.build(c, rest(90), false, false, false).bigContentView.apply(c, FrameLayout(c))
        assertTrue(v.findViewById<Chronometer>(R.id.rest_time).isCountDown)
        assertEquals("Last set. Then Leg Curl", v.findViewById<TextView>(R.id.rest_after).text.toString())
    }

    @Test @Config(sdk = [34]) fun marksThatAreStillAhead() {
        RestAlarm.schedule(c, rest(90)); assertEquals(3, alarms())
        RestAlarm.schedule(c, rest(90)); assertEquals(3, alarms())
        RestAlarm.schedule(c, rest(7)); assertEquals(2, alarms())
        RestAlarm.schedule(c, rest(90, false)); assertEquals(1, alarms())
        assertEquals(1, shown().size)
        RestAlarm.cancel(c); assertEquals(0, alarms()); assertEquals(0, shown().size)
    }

    @Test @Config(sdk = [34]) fun theSetStartsByItself() {
        val r = rest(-2)
        RestAlarm.fire(c, 0, r)
        assertEquals(listOf("Now: Set 4 of 4"), shown().map { it.extras.getCharSequence(Notification.EXTRA_TITLE).toString() })
    }
}
