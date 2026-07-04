package ro.rheinsystems.attendancekiosk

import java.time.LocalDateTime
import java.time.LocalTime

private val RESTART_TIMES = listOf(
    LocalTime.of(5, 0),
    LocalTime.of(22, 0),
)

/**
 * Returns the next occurrence of a kiosk restart time (05:00 or 22:00),
 * strictly after [now]. If [now] is already past today's 22:00, the result
 * is tomorrow's 05:00.
 */
fun nextRestartAt(now: LocalDateTime): LocalDateTime {
    val today = now.toLocalDate()
    val candidates = (0..1).flatMap { dayOffset ->
        val date = today.plusDays(dayOffset.toLong())
        RESTART_TIMES.map { date.atTime(it) }
    }
    return candidates.first { it.isAfter(now) }
}
