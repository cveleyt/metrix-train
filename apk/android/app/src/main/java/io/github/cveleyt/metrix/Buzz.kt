package io.github.cveleyt.metrix

import android.content.Context
import android.media.AudioAttributes
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

object Buzz {
    /** Seconds left when the phone vibrates during a rest: one long at 10, two at 5, three strong ones when the set starts. */
    val MARKS = intArrayOf(10, 5, 0)

    fun mark(c: Context, left: Int) = when (left) {
        10 -> play(c, longArrayOf(0, 400), null)
        5 -> play(c, longArrayOf(0, 250, 150, 250), null)
        else -> play(c, longArrayOf(0, 500, 150, 500, 150, 800), null)
    }

    /** Sent as an alarm: Android drops other vibrations from an app that is not on screen, and silent mode mutes them. */
    fun play(c: Context, t: LongArray, a: IntArray?) {
        val v = (if (Build.VERSION.SDK_INT >= 31) c.getSystemService(VibratorManager::class.java).defaultVibrator else c.getSystemService(Vibrator::class.java)) ?: return
        if (t.sum() == 0L) return
        val fx = if (a != null && v.hasAmplitudeControl()) VibrationEffect.createWaveform(t, a, -1) else VibrationEffect.createWaveform(t, -1)
        if (Build.VERSION.SDK_INT >= 33) v.vibrate(fx, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
        else @Suppress("DEPRECATION") v.vibrate(fx, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
    }
}
