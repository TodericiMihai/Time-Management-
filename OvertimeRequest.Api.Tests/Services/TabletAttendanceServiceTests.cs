using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using OvertimeRequest.Api.Services.Implementations;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Attendance;
using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Tests.Services;

/// <summary>
/// Unit tests for <see cref="TabletAttendanceService"/> backed by EF Core InMemory.
/// Covers the two behaviors the test PR review flagged:
///   - GetDailyAttendanceObservationsAsync aggregates sign-in/sign-out text per user per day
///   - SignInAsync / SignOutAsync clamp custom times (no future, no older than 24h)
/// </summary>
public class TabletAttendanceServiceTests
{
    private static OvertimeDbContext NewContext()
    {
        var options = new DbContextOptionsBuilder<OvertimeDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        return new OvertimeDbContext(options);
    }

    private static TabletAttendanceService NewService(OvertimeDbContext ctx) =>
        new(ctx, NullLogger<TabletAttendanceService>.Instance);

    private static async Task<int> SeedUserAsync(OvertimeDbContext ctx, string name = "Test User")
    {
        var user = new User
        {
            EntraObjectId = Guid.NewGuid().ToString(),
            UPN = $"{Guid.NewGuid()}@test.local",
            DisplayName = name,
            IsActive = true,
        };
        ctx.Users.Add(user);
        await ctx.SaveChangesAsync();
        return user.Id;
    }

    [Fact]
    public async Task GetDailyAttendanceObservations_AggregatesSignInAndSignOutTextPerDay()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);
        var today = DateTime.UtcNow.Date;

        ctx.TabletAttendances.AddRange(
            new TabletAttendance
            {
                UserId = userId,
                StartTime = today.AddHours(7),
                EndTime = today.AddHours(12),
                SignInObservations = "late due to traffic",
                Observations = "left early for doctor",
                CreatedAt = DateTime.UtcNow,
            },
            new TabletAttendance
            {
                UserId = userId,
                StartTime = today.AddHours(13),
                EndTime = today.AddHours(16),
                SignInObservations = "came back after lunch",
                Observations = null,
                CreatedAt = DateTime.UtcNow,
            });
        await ctx.SaveChangesAsync();

        var service = NewService(ctx);
        var result = await service.GetDailyAttendanceObservationsAsync(today, today);

        Assert.True(result.ContainsKey(userId));
        var day = result[userId][today];
        Assert.Contains("late due to traffic", day.SignInObservations);
        Assert.Contains("came back after lunch", day.SignInObservations);
        Assert.Equal("left early for doctor", day.SignOutObservations);
    }

    [Fact]
    public async Task GetDailyAttendanceObservations_IgnoresRecordsOutsideRange()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);
        var today = DateTime.UtcNow.Date;

        ctx.TabletAttendances.Add(new TabletAttendance
        {
            UserId = userId,
            StartTime = today.AddDays(-7).AddHours(9),
            EndTime = today.AddDays(-7).AddHours(17),
            SignInObservations = "should be ignored",
            CreatedAt = DateTime.UtcNow,
        });
        await ctx.SaveChangesAsync();

        var service = NewService(ctx);
        var result = await service.GetDailyAttendanceObservationsAsync(today, today);

        Assert.Empty(result);
    }

    [Fact]
    public async Task GetDailyAttendanceObservations_SkipsRecordsWithNoText()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);
        var today = DateTime.UtcNow.Date;

        ctx.TabletAttendances.Add(new TabletAttendance
        {
            UserId = userId,
            StartTime = today.AddHours(9),
            EndTime = today.AddHours(17),
            SignInObservations = null,
            Observations = null,
            CreatedAt = DateTime.UtcNow,
        });
        await ctx.SaveChangesAsync();

        var service = NewService(ctx);
        var result = await service.GetDailyAttendanceObservationsAsync(today, today);

        Assert.Empty(result);
    }

    [Fact]
    public async Task SignIn_CustomStartTimeInTheFuture_Throws()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);
        var service = NewService(ctx);

        var future = DateTime.UtcNow.AddHours(2);
        var ex = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.SignInAsync(userId, new OvertimeRequest.Api.DTOs.Attendance.SignInDto
            {
                CustomStartTime = future,
                SignInObservations = "motive",
            }));
        Assert.Contains("future", ex.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task SignIn_CustomStartTimeOlderThan24Hours_Throws()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);
        var service = NewService(ctx);

        var ancient = DateTime.UtcNow.AddDays(-3);
        var ex = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.SignInAsync(userId, new OvertimeRequest.Api.DTOs.Attendance.SignInDto
            {
                CustomStartTime = ancient,
                SignInObservations = "motive",
            }));
        Assert.Contains("24", ex.Message);
    }

    [Fact]
    public async Task SignIn_RecentCustomStartTime_Succeeds()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);
        var service = NewService(ctx);

        var twoHoursAgo = DateTime.UtcNow.AddHours(-2);
        var result = await service.SignInAsync(userId, new OvertimeRequest.Api.DTOs.Attendance.SignInDto
        {
            CustomStartTime = twoHoursAgo,
            SignInObservations = "came in late",
        });

        Assert.Equal("came in late", result.SignInObservations);
    }

    /// <summary>
    /// Regression: ASP.NET binds query-string DateTimes with Kind=Unspecified, but Npgsql
    /// rejects Unspecified-Kind values when binding to `timestamp with time zone` columns.
    /// The service must normalize to Kind=Utc before querying. EF InMemory does not enforce
    /// the Kind constraint, so this test locks in the contract — if the call ever runs against
    /// a real Postgres provider in tests, it must accept Unspecified inputs.
    /// </summary>
    [Fact]
    public async Task GetAttendanceRecordsAsync_AcceptsUnspecifiedKindDates()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);

        var startUtc = new DateTime(2026, 4, 28, 8, 0, 0, DateTimeKind.Utc);
        ctx.TabletAttendances.Add(new TabletAttendance
        {
            UserId = userId,
            StartTime = startUtc,
            EndTime = startUtc.AddHours(8),
            CreatedAt = DateTime.UtcNow,
        });
        await ctx.SaveChangesAsync();

        var service = NewService(ctx);

        var fromUnspec = new DateTime(2026, 4, 28); // Kind = Unspecified
        var toUnspec = new DateTime(2026, 4, 29);   // Kind = Unspecified
        Assert.Equal(DateTimeKind.Unspecified, fromUnspec.Kind);
        Assert.Equal(DateTimeKind.Unspecified, toUnspec.Kind);

        var records = await service.GetAttendanceRecordsAsync(fromUnspec, toUnspec);

        Assert.Single(records);
        Assert.Equal(userId, records[0].UserId);
    }

    /// <summary>
    /// Regression: stored StartTime values carry a real time-of-day (clock-ins are
    /// typically 08:00, not midnight), so an inclusive `&lt;= to` against `to` parsed
    /// at 00:00 silently dropped the entire `to` calendar day. Both same-day queries
    /// (28→28) and multi-day queries (28→29 returning the 29th's 08:00 record) must
    /// include records on the upper-bound day.
    /// </summary>
    [Fact]
    public async Task GetAttendanceRecordsAsync_IncludesRecordsOnUpperBoundDay()
    {
        using var ctx = NewContext();
        var userId = await SeedUserAsync(ctx);

        var day28 = new DateTime(2026, 4, 28, 8, 0, 0, DateTimeKind.Utc);
        var day29 = new DateTime(2026, 4, 29, 8, 0, 0, DateTimeKind.Utc);
        ctx.TabletAttendances.AddRange(
            new TabletAttendance
            {
                UserId = userId,
                StartTime = day28,
                EndTime = day28.AddHours(8),
                CreatedAt = DateTime.UtcNow,
            },
            new TabletAttendance
            {
                UserId = userId,
                StartTime = day29,
                EndTime = day29.AddHours(8),
                CreatedAt = DateTime.UtcNow,
            });
        await ctx.SaveChangesAsync();

        var service = NewService(ctx);

        var sameDay = await service.GetAttendanceRecordsAsync(
            new DateTime(2026, 4, 28), new DateTime(2026, 4, 28));
        Assert.Single(sameDay);
        Assert.Equal(day28, sameDay[0].StartTime);

        var twoDay = await service.GetAttendanceRecordsAsync(
            new DateTime(2026, 4, 28), new DateTime(2026, 4, 29));
        Assert.Equal(2, twoDay.Count);
        Assert.Contains(twoDay, r => r.StartTime == day28);
        Assert.Contains(twoDay, r => r.StartTime == day29);
    }
}
