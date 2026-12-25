package io.github.cveleyt.metrix

import org.junit.Assert.assertEquals
import org.junit.Test

class TallyTest {
    private val phone = listOf(Entry(0, 10, 60), Entry(10, 20, 34))
    private val samsung = listOf(Entry(0, 20, 182))

    @Test fun lowTotalIsRaisedToTheBestApp() = assertEquals(182, Tally.day(94, mapOf("phone" to phone, "samsung" to samsung)))
    @Test fun higherTotalStays() = assertEquals(250, Tally.day(250, mapOf("phone" to phone, "samsung" to samsung)))
    @Test fun missingTotalUsesTheBestApp() = assertEquals(182, Tally.day(0, mapOf("phone" to phone, "samsung" to samsung)))
    @Test fun nothingIsZero() = assertEquals(0, Tally.day(0, emptyMap()))
    @Test fun entriesThatTouchAreAdded() = assertEquals(94, Tally.one(phone.reversed()))
    @Test fun overlappingEntriesCountOnce() = assertEquals(182, Tally.one(samsung + phone))
}
