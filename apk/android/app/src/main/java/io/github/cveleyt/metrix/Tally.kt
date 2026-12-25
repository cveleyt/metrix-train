package io.github.cveleyt.metrix

/** One entry an app wrote: from and to in milliseconds, n steps. */
data class Entry(val from: Long, val to: Long, val n: Long)

object Tally {
    /** Steps of one app. Entries of the same app that overlap count once, with the biggest. */
    fun one(l: List<Entry>): Long {
        var sum = 0L
        var best = 0L
        var end = Long.MIN_VALUE
        l.sortedBy { it.from }.forEach { e ->
            if (e.from >= end) { sum += best; best = e.n } else best = maxOf(best, e.n)
            end = maxOf(end, e.to)
        }
        return sum + best
    }

    /**
     * Steps of one day. Health Connect's own total lets the app at the top of its list win for the same minutes,
     * so it can be lower than what one app counted. A day never shows less than its best app. Apps are never added up.
     */
    fun day(total: Long, apps: Map<String, List<Entry>>): Long = maxOf(total, apps.values.maxOfOrNull { one(it) } ?: 0)
}
