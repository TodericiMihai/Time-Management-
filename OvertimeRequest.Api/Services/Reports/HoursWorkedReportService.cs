using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Reports;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Services.Reports;

/// <summary>
/// Service for generating hours worked reports from time entries
/// </summary>
public class HoursWorkedReportService : IHoursWorkedReportService
{
    private readonly OvertimeDbContext _dbContext;
    private readonly ILogger<HoursWorkedReportService> _logger;

    public HoursWorkedReportService(
        OvertimeDbContext dbContext,
        ILogger<HoursWorkedReportService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<HoursWorkedReportResponseDto> GenerateReportAsync(
        HoursWorkedReportRequestDto request,
        CancellationToken cancellationToken = default)
    {
        _logger.LogInformation(
            "Generating hours worked report for period {Period} from {Start} to {End}",
            request.Period, request.StartDate, request.EndDate);

        // Build base query with filters
        var query = BuildBaseQuery(request);

        // Execute query and get raw data
        var timeEntries = await query
            .Select(te => new TimeEntryData
            {
                Id = te.Id,
                UserId = te.UserId,
                UserName = te.User != null ? te.User.DisplayName : "Unknown",
                UserRole = te.User != null ? te.User.Role.ToString() : "Unknown",
                UserIsActive = te.User != null && te.User.IsActive,
                Date = te.Date,
                Hours = te.Hours,
                ProjectId = te.Task != null ? te.Task.ProjectId : null,
                ProjectName = te.Task != null ? te.Task.ProjectName : null
            })
            .ToListAsync(cancellationToken);

        // Group by period
        var groupedEntries = GroupByPeriod(timeEntries, request.Period);

        // Build chart data
        var chartData = BuildChartData(timeEntries, request.Period);

        // Calculate summary
        var distinctUsers = timeEntries.Select(e => e.UserId).Distinct().Count();
        var summary = new HoursWorkedSummaryDto
        {
            TotalHours = timeEntries.Sum(e => e.Hours),
            TotalEmployees = distinctUsers,
            TotalProjects = timeEntries.Select(e => e.ProjectId).Distinct().Count(),
            AverageHoursPerEmployee = distinctUsers > 0
                ? timeEntries.Sum(e => e.Hours) / distinctUsers
                : 0
        };

        return new HoursWorkedReportResponseDto
        {
            Period = request.Period,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            GeneratedAt = DateTime.UtcNow,
            Summary = summary,
            Entries = groupedEntries,
            ChartData = chartData
        };
    }

    private IQueryable<DataAccess.Entities.TimeTracking.TimeEntry> BuildBaseQuery(HoursWorkedReportRequestDto request)
    {
        // Normalize dates to UTC for PostgreSQL compatibility
        var startDate = DateTime.SpecifyKind(request.StartDate.Date, DateTimeKind.Utc);
        var endDate = DateTime.SpecifyKind(request.EndDate.Date, DateTimeKind.Utc);

        var query = _dbContext.TimeEntries
            .AsNoTracking()
            .Include(te => te.User)
            .Include(te => te.Task)
            .Where(te => te.Date >= startDate && te.Date <= endDate)
            .AsQueryable();

        // Filter by user(s)
        if (request.UserIds != null && request.UserIds.Count > 0)
        {
            query = query.Where(te => request.UserIds.Contains(te.UserId));
        }
        else if (request.UserId.HasValue)
        {
            query = query.Where(te => te.UserId == request.UserId.Value);
        }

        // Filter by role
        if (!string.IsNullOrEmpty(request.Role) && request.Role != "All")
        {
            if (Enum.TryParse<UserRole>(request.Role, out var role))
            {
                query = query.Where(te => te.User.Role == role);
            }
        }

        // Filter by project(s)
        if (request.ProjectIds != null && request.ProjectIds.Count > 0)
        {
            query = query.Where(te => request.ProjectIds.Contains(te.Task.ProjectId));
        }
        else if (!string.IsNullOrEmpty(request.ProjectId))
        {
            query = query.Where(te => te.Task.ProjectId == request.ProjectId);
        }

        return query;
    }

    public async Task<List<EmployeeDailyHoursDto>> GetDailyBreakdownAsync(
        HoursWorkedReportRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var query = BuildBaseQuery(request);

        var timeEntries = await query
            .Select(te => new { te.UserId, te.Date, te.Hours })
            .ToListAsync(cancellationToken);

        return timeEntries
            .GroupBy(e => new { e.UserId, e.Date })
            .Select(g => new EmployeeDailyHoursDto
            {
                UserId = g.Key.UserId,
                Date = g.Key.Date,
                TotalHours = g.Sum(e => e.Hours)
            })
            .OrderBy(e => e.UserId)
            .ThenBy(e => e.Date)
            .ToList();
    }

    private List<HoursWorkedEntryDto> GroupByPeriod(List<TimeEntryData> entries, string period)
    {
        return period.ToLower() switch
        {
            "day" => GroupByDay(entries),
            "week" => GroupByWeek(entries),
            "month" => GroupByMonth(entries),
            "year" => GroupByYear(entries),
            _ => GroupByMonth(entries)
        };
    }

    private List<HoursWorkedEntryDto> GroupByDay(List<TimeEntryData> entries)
    {
        return entries
            .GroupBy(e => new { e.UserId, e.UserName, e.UserRole, e.UserIsActive, e.ProjectId, e.ProjectName, e.Date })
            .Select(g => new HoursWorkedEntryDto
            {
                UserId = g.Key.UserId,
                UserName = g.Key.UserName,
                UserRole = g.Key.UserRole,
                IsActive = g.Key.UserIsActive,
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                PeriodLabel = g.Key.Date.ToString("yyyy-MM-dd"),
                PeriodStart = g.Key.Date,
                TotalHours = g.Sum(e => e.Hours)
            })
            .OrderBy(e => e.PeriodStart)
            .ThenBy(e => e.UserName)
            .ToList();
    }

    private List<HoursWorkedEntryDto> GroupByWeek(List<TimeEntryData> entries)
    {
        return entries
            .GroupBy(e => new
            {
                e.UserId,
                e.UserName,
                e.UserRole,
                e.UserIsActive,
                e.ProjectId,
                e.ProjectName,
                Year = DateTimeUtilities.GetIso8601Year(e.Date),
                Week = DateTimeUtilities.GetIso8601WeekOfYear(e.Date)
            })
            .Select(g => new HoursWorkedEntryDto
            {
                UserId = g.Key.UserId,
                UserName = g.Key.UserName,
                UserRole = g.Key.UserRole,
                IsActive = g.Key.UserIsActive,
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                PeriodLabel = $"{g.Key.Year}-W{g.Key.Week:D2}",
                PeriodStart = DateTimeUtilities.FirstDateOfWeek(g.Key.Year, g.Key.Week),
                TotalHours = g.Sum(e => e.Hours)
            })
            .OrderBy(e => e.PeriodStart)
            .ThenBy(e => e.UserName)
            .ToList();
    }

    private List<HoursWorkedEntryDto> GroupByMonth(List<TimeEntryData> entries)
    {
        return entries
            .GroupBy(e => new
            {
                e.UserId,
                e.UserName,
                e.UserRole,
                e.UserIsActive,
                e.ProjectId,
                e.ProjectName,
                Year = e.Date.Year,
                Month = e.Date.Month
            })
            .Select(g => new HoursWorkedEntryDto
            {
                UserId = g.Key.UserId,
                UserName = g.Key.UserName,
                UserRole = g.Key.UserRole,
                IsActive = g.Key.UserIsActive,
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                PeriodLabel = $"{g.Key.Year}-{g.Key.Month:D2}",
                PeriodStart = new DateTime(g.Key.Year, g.Key.Month, 1),
                TotalHours = g.Sum(e => e.Hours)
            })
            .OrderBy(e => e.PeriodStart)
            .ThenBy(e => e.UserName)
            .ToList();
    }

    private List<HoursWorkedEntryDto> GroupByYear(List<TimeEntryData> entries)
    {
        return entries
            .GroupBy(e => new
            {
                e.UserId,
                e.UserName,
                e.UserRole,
                e.UserIsActive,
                e.ProjectId,
                e.ProjectName,
                Year = e.Date.Year
            })
            .Select(g => new HoursWorkedEntryDto
            {
                UserId = g.Key.UserId,
                UserName = g.Key.UserName,
                UserRole = g.Key.UserRole,
                IsActive = g.Key.UserIsActive,
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                PeriodLabel = g.Key.Year.ToString(),
                PeriodStart = new DateTime(g.Key.Year, 1, 1),
                TotalHours = g.Sum(e => e.Hours)
            })
            .OrderBy(e => e.PeriodStart)
            .ThenBy(e => e.UserName)
            .ToList();
    }

    private HoursWorkedChartDataDto BuildChartData(List<TimeEntryData> entries, string period)
    {
        // Hours by role (pie chart)
        var hoursByRole = entries
            .GroupBy(e => e.UserRole)
            .Select(g => new RoleHoursDto
            {
                Role = g.Key,
                TotalHours = g.Sum(e => e.Hours),
                EmployeeCount = g.Select(e => e.UserId).Distinct().Count()
            })
            .OrderByDescending(r => r.TotalHours)
            .ToList();

        // Hours over time (line/bar chart)
        var hoursOverTime = GetHoursOverTime(entries, period);

        // Top 10 employees
        var topEmployees = entries
            .GroupBy(e => new { e.UserId, e.UserName, e.UserRole })
            .Select(g => new EmployeeHoursDto
            {
                UserId = g.Key.UserId,
                UserName = g.Key.UserName,
                Role = g.Key.UserRole,
                TotalHours = g.Sum(e => e.Hours)
            })
            .OrderByDescending(e => e.TotalHours)
            .Take(10)
            .ToList();

        // Top 10 projects
        var topProjects = entries
            .GroupBy(e => new { e.ProjectId, e.ProjectName })
            .Select(g => new ProjectHoursDto
            {
                ProjectId = g.Key.ProjectId ?? "Unknown",
                ProjectName = g.Key.ProjectName ?? "Unknown",
                TotalHours = g.Sum(e => e.Hours),
                EmployeeCount = g.Select(e => e.UserId).Distinct().Count()
            })
            .OrderByDescending(p => p.TotalHours)
            .Take(10)
            .ToList();

        return new HoursWorkedChartDataDto
        {
            HoursByRole = hoursByRole,
            HoursOverTime = hoursOverTime,
            TopEmployees = topEmployees,
            TopProjects = topProjects
        };
    }

    private List<TimeSeriesPointDto> GetHoursOverTime(List<TimeEntryData> entries, string period)
    {
        return period.ToLower() switch
        {
            "day" => entries
                .GroupBy(e => e.Date)
                .Select(g => new TimeSeriesPointDto
                {
                    Label = g.Key.ToString("yyyy-MM-dd"),
                    Date = g.Key,
                    TotalHours = g.Sum(e => e.Hours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "week" => entries
                .GroupBy(e => new { Year = DateTimeUtilities.GetIso8601Year(e.Date), Week = DateTimeUtilities.GetIso8601WeekOfYear(e.Date) })
                .Select(g => new TimeSeriesPointDto
                {
                    Label = $"W{g.Key.Week}",
                    Date = DateTimeUtilities.FirstDateOfWeek(g.Key.Year, g.Key.Week),
                    TotalHours = g.Sum(e => e.Hours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "month" => entries
                .GroupBy(e => new { Year = e.Date.Year, Month = e.Date.Month })
                .Select(g => new TimeSeriesPointDto
                {
                    Label = $"{g.Key.Year}-{g.Key.Month:D2}",
                    Date = new DateTime(g.Key.Year, g.Key.Month, 1),
                    TotalHours = g.Sum(e => e.Hours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "year" => entries
                .GroupBy(e => e.Date.Year)
                .Select(g => new TimeSeriesPointDto
                {
                    Label = g.Key.ToString(),
                    Date = new DateTime(g.Key, 1, 1),
                    TotalHours = g.Sum(e => e.Hours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            _ => new List<TimeSeriesPointDto>()
        };
    }

    /// <summary>
    /// Internal class to hold time entry data for processing
    /// </summary>
    private class TimeEntryData
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string UserRole { get; set; } = string.Empty;
        public bool UserIsActive { get; set; }
        public DateTime Date { get; set; }
        public decimal Hours { get; set; }
        public string? ProjectId { get; set; }
        public string? ProjectName { get; set; }
    }
}
