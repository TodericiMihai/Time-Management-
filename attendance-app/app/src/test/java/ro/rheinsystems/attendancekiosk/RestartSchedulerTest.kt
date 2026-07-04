package ro.rheinsystems.attendancekiosk

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDateTime

class RestartSchedulerTest {

    @Test
    fun `before 05_00 picks today 05_00`() {
        val now = LocalDateTime.of(2026, 4, 22, 4, 59)
        assertEquals(LocalDateTime.of(2026, 4, 22, 5, 0), nextRestartAt(now))
    }

    @Test
    fun `between 05_00 and 22_00 picks today 22_00`() {
        val now = LocalDateTime.of(2026, 4, 22, 12, 30)
        assertEquals(LocalDateTime.of(2026, 4, 22, 22, 0), nextRestartAt(now))
    }

    @Test
    fun `exactly at 05_00 still picks today 22_00 since result must be strictly after now`() {
        val now = LocalDateTime.of(2026, 4, 22, 5, 0)
        assertEquals(LocalDateTime.of(2026, 4, 22, 22, 0), nextRestartAt(now))
    }

    @Test
    fun `after 22_00 picks tomorrow 05_00`() {
        val now = LocalDateTime.of(2026, 4, 22, 23, 15)
        assertEquals(LocalDateTime.of(2026, 4, 23, 5, 0), nextRestartAt(now))
    }

    @Test
    fun `late-night exactly at 22_00 still picks tomorrow 05_00`() {
        val now = LocalDateTime.of(2026, 4, 22, 22, 0)
        assertEquals(LocalDateTime.of(2026, 4, 23, 5, 0), nextRestartAt(now))
    }
}
