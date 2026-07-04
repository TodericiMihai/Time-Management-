using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Attendance;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Attendance;

namespace OvertimeRequest.Api.Services.Implementations;

public class TabletAttendanceService : ITabletAttendanceService
{
    // Kiosk clients can send a custom time, but we reject anything in the future
    // or more than this many hours in the past to prevent back-dated fraud.
    private static readonly TimeSpan MaxCustomTimeAge = TimeSpan.FromHours(24);

    private readonly OvertimeDbContext _context;
    private readonly ILogger<TabletAttendanceService> _logger;

    public TabletAttendanceService(OvertimeDbContext context, ILogger<TabletAttendanceService> logger)
    {
        _context = context;
        _logger = logger;
    }

    private static DateTime ValidateAndNormalizeCustomTime(DateTime value, string fieldName)
    {
        var utc = value.ToUniversalTime();
        var now = DateTime.UtcNow;
        if (utc > now)
        {
            throw new InvalidOperationException($"{fieldName} cannot be in the future.");
        }
        if (now - utc > MaxCustomTimeAge)
        {
            throw new InvalidOperationException($"{fieldName} cannot be more than {MaxCustomTimeAge.TotalHours:0} hours in the past.");
        }
        return utc;
    }

    public async Task<List<EmployeeAttendanceStatusDto>> GetAllEmployeeStatusesAsync()
    {
        var employees = await _context.Users
            .Where(u => u.IsActive)
            .OrderBy(u => u.DisplayName)
            .Select(u => new
            {
                u.Id,
                u.DisplayName,
                OpenAttendance = _context.TabletAttendances
                    .Where(a => a.UserId == u.Id && a.EndTime == null)
                    .OrderByDescending(a => a.StartTime)
                    .FirstOrDefault()
            })
            .ToListAsync();

        return employees.Select(e => new EmployeeAttendanceStatusDto
        {
            UserId = e.Id,
            DisplayName = e.DisplayName,
            IsSignedIn = e.OpenAttendance != null,
            ActiveAttendanceId = e.OpenAttendance?.Id,
            SignedInAt = e.OpenAttendance?.StartTime
        }).ToList();
    }

    public async Task<TabletAttendanceDto> SignInAsync(int userId, SignInDto dto)
    {
        // Check user exists and is active
        var user = await _context.Users.FindAsync(userId);
        if (user == null || !user.IsActive)
        {
            throw new InvalidOperationException("User not found or inactive.");
        }

        // Custom start time requires a motive
        var trimmedMotive = dto.SignInObservations?.Trim();
        if (dto.CustomStartTime.HasValue && string.IsNullOrEmpty(trimmedMotive))
        {
            throw new InvalidOperationException("A motive is required when signing in at a custom time.");
        }

        // Check no open attendance already exists
        var existing = await _context.TabletAttendances
            .AnyAsync(a => a.UserId == userId && a.EndTime == null);

        if (existing)
        {
            throw new InvalidOperationException("Employee is already signed in.");
        }

        var startTime = dto.CustomStartTime.HasValue
            ? ValidateAndNormalizeCustomTime(dto.CustomStartTime.Value, "Start time")
            : DateTime.UtcNow;

        var attendance = new TabletAttendance
        {
            UserId = userId,
            StartTime = startTime,
            SignInObservations = dto.CustomStartTime.HasValue ? trimmedMotive : null
        };

        _context.TabletAttendances.Add(attendance);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Employee {UserId} ({Name}) signed in at {Time}",
            userId, user.DisplayName, attendance.StartTime);

        return new TabletAttendanceDto
        {
            Id = attendance.Id,
            UserId = userId,
            UserName = user.DisplayName,
            StartTime = attendance.StartTime,
            EndTime = null,
            Observations = null,
            SignInObservations = attendance.SignInObservations
        };
    }

    public async Task<TabletAttendanceDto> SignOutAsync(int attendanceId, SignOutDto dto)
    {
        var attendance = await _context.TabletAttendances
            .Include(a => a.User)
            .FirstOrDefaultAsync(a => a.Id == attendanceId);

        if (attendance == null)
        {
            throw new InvalidOperationException("Attendance record not found.");
        }

        if (attendance.EndTime != null)
        {
            throw new InvalidOperationException("Already signed out.");
        }

        attendance.EndTime = dto.CustomEndTime.HasValue
            ? ValidateAndNormalizeCustomTime(dto.CustomEndTime.Value, "End time")
            : DateTime.UtcNow;

        if (attendance.EndTime <= attendance.StartTime)
        {
            throw new InvalidOperationException("End time must be after start time.");
        }

        attendance.Observations = dto.Observations;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Employee {UserId} ({Name}) signed out at {Time}",
            attendance.UserId, attendance.User.DisplayName, attendance.EndTime);

        return new TabletAttendanceDto
        {
            Id = attendance.Id,
            UserId = attendance.UserId,
            UserName = attendance.User.DisplayName,
            StartTime = attendance.StartTime,
            EndTime = attendance.EndTime,
            Observations = attendance.Observations,
            SignInObservations = attendance.SignInObservations
        };
    }

    public async Task<List<TabletAttendanceDto>> GetAttendanceRecordsAsync(DateTime from, DateTime to)
    {
        if (from > to)
        {
            throw new ArgumentException("'from' date must be before or equal to 'to' date.");
        }

        // Npgsql requires UTC Kind for `timestamp with time zone` parameters.
        // Callers (e.g. controllers binding from query strings) may pass Unspecified Kind.
        // Use day-after `to` as an exclusive upper bound so the entire `to` calendar day
        // is included regardless of the time-of-day component on stored StartTime values
        // (clock-ins are typically at 08:00, not midnight).
        var utcFrom = DateTime.SpecifyKind(from.Date, DateTimeKind.Utc);
        var utcToExclusive = DateTime.SpecifyKind(to.Date.AddDays(1), DateTimeKind.Utc);

        return await _context.TabletAttendances
            .Include(a => a.User)
            .Where(a => a.StartTime >= utcFrom && a.StartTime < utcToExclusive)
            .OrderByDescending(a => a.StartTime)
            .Select(a => new TabletAttendanceDto
            {
                Id = a.Id,
                UserId = a.UserId,
                UserName = a.User.DisplayName,
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                Observations = a.Observations,
                SignInObservations = a.SignInObservations
            })
            .ToListAsync();
    }

    public async Task<Dictionary<int, Dictionary<DateTime, decimal>>> GetDailyAttendanceHoursAsync(DateTime startDate, DateTime endDate)
    {
        if (startDate > endDate)
        {
            throw new ArgumentException("Start date must be before or equal to end date.");
        }

        // Ensure UTC for PostgreSQL timestamp with time zone comparison
        var utcStart = DateTime.SpecifyKind(startDate.Date, DateTimeKind.Utc);
        var utcEnd = DateTime.SpecifyKind(endDate.Date.AddDays(1), DateTimeKind.Utc);

        var records = await _context.TabletAttendances
            .Where(a => a.StartTime >= utcStart && a.StartTime < utcEnd && a.EndTime != null)
            .ToListAsync();

        var result = new Dictionary<int, Dictionary<DateTime, decimal>>();

        foreach (var record in records)
        {
            var date = record.StartTime.ToLocalTime().Date;
            var hours = (decimal)(record.EndTime!.Value - record.StartTime).TotalHours;

            if (!result.ContainsKey(record.UserId))
                result[record.UserId] = new Dictionary<DateTime, decimal>();

            if (result[record.UserId].ContainsKey(date))
                result[record.UserId][date] += hours;
            else
                result[record.UserId][date] = hours;
        }

        return result;
    }

    public async Task<Dictionary<int, Dictionary<DateTime, DailyAttendanceObservations>>> GetDailyAttendanceObservationsAsync(DateTime startDate, DateTime endDate)
    {
        if (startDate > endDate)
        {
            throw new ArgumentException("Start date must be before or equal to end date.");
        }

        var utcStart = DateTime.SpecifyKind(startDate.Date, DateTimeKind.Utc);
        var utcEnd = DateTime.SpecifyKind(endDate.Date.AddDays(1), DateTimeKind.Utc);

        var records = await _context.TabletAttendances
            .Where(a => a.StartTime >= utcStart && a.StartTime < utcEnd
                && (a.SignInObservations != null || a.Observations != null))
            .ToListAsync();

        var result = new Dictionary<int, Dictionary<DateTime, DailyAttendanceObservations>>();

        foreach (var record in records)
        {
            var date = record.StartTime.ToLocalTime().Date;

            if (!result.TryGetValue(record.UserId, out var byDate))
            {
                byDate = new Dictionary<DateTime, DailyAttendanceObservations>();
                result[record.UserId] = byDate;
            }

            if (!byDate.TryGetValue(date, out var obs))
            {
                obs = new DailyAttendanceObservations();
                byDate[date] = obs;
            }

            obs.SignInObservations = Append(obs.SignInObservations, record.SignInObservations);
            obs.SignOutObservations = Append(obs.SignOutObservations, record.Observations);
        }

        return result;
    }

    // Newline is a more reliable separator than " | " since that literal can appear
    // inside user-typed observations; Excel renders newlines inside a cell via wrap-text.
    private const string ObservationSeparator = "\n---\n";

    private static string? Append(string? existing, string? addition)
    {
        if (string.IsNullOrWhiteSpace(addition)) return existing;
        return string.IsNullOrWhiteSpace(existing)
            ? addition
            : $"{existing}{ObservationSeparator}{addition}";
    }
}
