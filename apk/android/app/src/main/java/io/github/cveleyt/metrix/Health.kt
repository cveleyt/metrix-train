package io.github.cveleyt.metrix

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSObject
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.Period
import java.time.ZoneId
import kotlin.reflect.KClass

/** Reads steps and sleep from Health Connect. Never writes. */
object Health {
    val STEPS = HealthPermission.getReadPermission(StepsRecord::class)
    val SLEEP = HealthPermission.getReadPermission(SleepSessionRecord::class)
    private val DAY = Period.ofDays(1)

    fun ok(c: Context) = HealthConnectClient.getSdkStatus(c) == HealthConnectClient.SDK_AVAILABLE

    suspend fun granted(c: Context): Set<String> =
        if (ok(c)) HealthConnectClient.getOrCreate(c).permissionController.getGrantedPermissions() else emptySet()

    private suspend fun <T : Record> raw(c: Context, type: KClass<T>, from: LocalDateTime, to: LocalDateTime): List<T> {
        val out = mutableListOf<T>()
        var page: String? = null
        do {
            val r = HealthConnectClient.getOrCreate(c).readRecords(ReadRecordsRequest(type, TimeRangeFilter.between(from, to), pageSize = 5000, pageToken = page))
            out += r.records
            page = r.pageToken
        } while (!page.isNullOrEmpty() && out.size < 50_000)
        return out
    }

    /** Days without a total, although an app did write entries. Takes the app with the most, so nothing is counted twice. */
    private fun <T : Record> fill(o: JSObject, all: List<T>, day: (T) -> LocalDate, amount: (T) -> Long) {
        all.groupBy(day).forEach { (d, l) ->
            val best = l.groupBy { it.metadata.dataOrigin.packageName }.values.maxOf { a -> a.sumOf(amount) }
            if (!o.has(d.toString()) && best > 0) o.put(d.toString(), best)
        }
    }

    private fun minutes(s: SleepSessionRecord): Long {
        val awake = setOf(SleepSessionRecord.STAGE_TYPE_AWAKE, SleepSessionRecord.STAGE_TYPE_AWAKE_IN_BED, SleepSessionRecord.STAGE_TYPE_OUT_OF_BED)
        return Duration.between(s.startTime, s.endTime).toMinutes() - s.stages.filter { it.stage in awake }.sumOf { Duration.between(it.startTime, it.endTime).toMinutes() }
    }

    /**
     * Totals per day for the last days: {steps: {day: count}, sleep: {day: minutes}}.
     * Health Connect removes double counting between phone and watch, but it leaves out apps missing from its priority list.
     * Steps are never lower than the best single app (Tally). Sleep is filled from the entries on days without a total.
     * apps names who wrote the entries, by has today's steps of each app.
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
        val apps = sortedSetOf<String>()
        val by = JSObject()
        if (STEPS in got) {
            val all = raw(c, StepsRecord::class, first.atStartOfDay(), LocalDateTime.now())
            apps += all.map { "steps from " + it.metadata.dataOrigin.packageName }
            all.groupBy { it.startTime.atZone(it.startZoneOffset ?: ZoneId.systemDefault()).toLocalDate() }.forEach { (d, l) ->
                val per = l.groupBy({ it.metadata.dataOrigin.packageName }, { Entry(it.startTime.toEpochMilli(), it.endTime.toEpochMilli(), it.count) })
                val n = Tally.day(steps.optLong(d.toString(), 0), per)
                if (n > 0) steps.put(d.toString(), n)
                if (d == today) per.forEach { (app, e) -> by.put(app, Tally.one(e)) }
            }
        }
        if (SLEEP in got) {
            val all = raw(c, SleepSessionRecord::class, first.minusDays(1).atTime(18, 0), today.atTime(18, 0))
            apps += all.map { "sleep from " + it.metadata.dataOrigin.packageName }
            fill(sleep, all, { it.endTime.atZone(it.endZoneOffset ?: ZoneId.systemDefault()).toLocalDateTime().plusHours(6).toLocalDate() }, { minutes(it) })
        }
        return JSObject().put("steps", steps).put("sleep", sleep).put("apps", apps.joinToString(", ")).put("by", by)
    }
}
