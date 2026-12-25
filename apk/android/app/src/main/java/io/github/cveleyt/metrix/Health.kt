package io.github.cveleyt.metrix

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSObject
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.Period

/** Reads steps and sleep from Health Connect. Never writes. */
object Health {
    val STEPS = HealthPermission.getReadPermission(StepsRecord::class)
    val SLEEP = HealthPermission.getReadPermission(SleepSessionRecord::class)
    private val DAY = Period.ofDays(1)

    fun ok(c: Context) = HealthConnectClient.getSdkStatus(c) == HealthConnectClient.SDK_AVAILABLE

    suspend fun granted(c: Context): Set<String> =
        if (ok(c)) HealthConnectClient.getOrCreate(c).permissionController.getGrantedPermissions() else emptySet()

    /**
     * Totals per day for the last days: {steps: {day: count}, sleep: {day: minutes}}.
     * Health Connect removes double counting between phone and watch.
     * A night belongs to the day he woke up: from 18:00 the day before to 18:00.
     */
    suspend fun read(c: Context, days: Int): JSObject {
        val steps = JSObject()
        val sleep = JSObject()
        val got = granted(c)
        val today = LocalDate.now()
        val first = today.minusDays((days - 1).coerceIn(0, 29).toLong())
        if (STEPS in got) {
            val range = TimeRangeFilter.between(first.atStartOfDay(), LocalDateTime.now())
            HealthConnectClient.getOrCreate(c).aggregateGroupByPeriod(AggregateGroupByPeriodRequest(setOf(StepsRecord.COUNT_TOTAL), range, DAY)).forEach { b ->
                val n = b.result[StepsRecord.COUNT_TOTAL] ?: 0
                if (n > 0) steps.put(b.startTime.toLocalDate().toString(), n)
            }
        }
        if (SLEEP in got) {
            val range = TimeRangeFilter.between(first.minusDays(1).atTime(18, 0), today.atTime(18, 0))
            HealthConnectClient.getOrCreate(c).aggregateGroupByPeriod(AggregateGroupByPeriodRequest(setOf(SleepSessionRecord.SLEEP_DURATION_TOTAL), range, DAY)).forEach { b ->
                val m = b.result[SleepSessionRecord.SLEEP_DURATION_TOTAL]?.toMinutes() ?: 0
                if (m > 0) sleep.put(b.startTime.toLocalDate().plusDays(1).toString(), m)
            }
        }
        return JSObject().put("steps", steps).put("sleep", sleep)
    }
}
