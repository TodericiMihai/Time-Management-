namespace OvertimeRequest.Api.Common;

/// <summary>
/// Romanian public-holiday and weekend calendar.
/// Mirrors the frontend logic in <c>overtime-request-frontend/lib/utils/holidays-ro.ts</c> —
/// keep the two in sync. Easter is computed via Gauss's algorithm (Julian),
/// then shifted by 13 days to Gregorian; valid for years 1900–2099.
/// </summary>
public static class RomanianHolidays
{
    private static readonly object CacheLock = new();
    private static readonly Dictionary<int, HashSet<DateTime>> Cache = new();

    public static bool IsWeekend(DateTime date) =>
        date.DayOfWeek == DayOfWeek.Saturday || date.DayOfWeek == DayOfWeek.Sunday;

    public static bool IsHoliday(DateTime date)
    {
        var dateOnly = date.Date;
        return GetHolidays(dateOnly.Year).Contains(dateOnly);
    }

    public static bool IsNonWorkingDay(DateTime date) =>
        IsWeekend(date) || IsHoliday(date);

    private static HashSet<DateTime> GetHolidays(int year)
    {
        lock (CacheLock)
        {
            if (Cache.TryGetValue(year, out var cached))
            {
                return cached;
            }

            var easter = CalculateOrthodoxEaster(year);
            var goodFriday = easter.AddDays(-2);
            var easterMonday = easter.AddDays(1);
            var pentecost = easter.AddDays(49);
            var pentecostMonday = easter.AddDays(50);

            var holidays = new HashSet<DateTime>
            {
                new DateTime(year, 1, 1),   // Anul Nou
                new DateTime(year, 1, 2),   // A doua zi de Anul Nou
                new DateTime(year, 1, 6),   // Bobotează
                new DateTime(year, 1, 7),   // Sfântul Ion
                new DateTime(year, 1, 24),  // Unirea Principatelor Române
                goodFriday,                 // Vinerea Mare
                easter,                     // Paștele Ortodox
                easterMonday,               // A doua zi de Paște
                new DateTime(year, 5, 1),   // Ziua Muncii
                new DateTime(year, 6, 1),   // Ziua Copilului
                pentecost,                  // Rusaliile
                pentecostMonday,            // A doua zi de Rusalii
                new DateTime(year, 8, 15),  // Adormirea Maicii Domnului
                new DateTime(year, 11, 30), // Sfântul Andrei
                new DateTime(year, 12, 1),  // Ziua Națională
                new DateTime(year, 12, 25), // Crăciunul
                new DateTime(year, 12, 26), // A doua zi de Crăciun
            };

            Cache[year] = holidays;
            return holidays;
        }
    }

    private static DateTime CalculateOrthodoxEaster(int year)
    {
        var a = year % 4;
        var b = year % 7;
        var c = year % 19;
        var d = (19 * c + 15) % 30;
        var e = (2 * a + 4 * b - d + 34) % 7;
        var month = (d + e + 114) / 31;
        var day = ((d + e + 114) % 31) + 1;
        return new DateTime(year, month, day).AddDays(13);
    }
}
