using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Reports;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Requests;

namespace OvertimeRequest.Api.Services.Reports;

public class ProjectsReportService : IProjectsReportService
{
    private readonly OvertimeDbContext _dbContext;
    private readonly ILogger<ProjectsReportService> _logger;

    public ProjectsReportService(
        OvertimeDbContext dbContext,
        ILogger<ProjectsReportService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<ProjectsReportResponseDto> GenerateReportAsync(
        ProjectsReportRequestDto request,
        CancellationToken cancellationToken = default)
    {
        _logger.LogInformation(
            "Generating projects report for period {Period} from {Start} to {End}",
            request.Period, request.StartDate, request.EndDate);

        var startDate = DateTime.SpecifyKind(request.StartDate.Date, DateTimeKind.Utc);
        var endDate = DateTime.SpecifyKind(request.EndDate.Date, DateTimeKind.Utc);

        // Get time entry data grouped by project
        var timeEntryData = await GetTimeEntryData(startDate, endDate, request, cancellationToken);

        // Get overtime request data grouped by project
        var overtimeData = await GetOvertimeData(startDate, endDate, request, cancellationToken);

        // Get project metadata (PM name, active status)
        var projectMetadata = await GetProjectMetadata(cancellationToken);

        // Merge all project IDs from both sources
        var allProjectIds = timeEntryData.Select(t => t.ProjectId)
            .Union(overtimeData.Select(o => o.ProjectId))
            .Distinct()
            .ToList();

        // Filter by status if requested
        if (!string.IsNullOrEmpty(request.Status) && request.Status != "All")
        {
            allProjectIds = allProjectIds
                .Where(pid =>
                {
                    var meta = projectMetadata.GetValueOrDefault(pid);
                    if (meta == null) return request.Status == "Active"; // unknown projects treated as active
                    return request.Status == "Active" ? meta.IsActive : !meta.IsActive;
                })
                .ToList();
        }

        // Build entries
        var entries = BuildEntries(allProjectIds, timeEntryData, overtimeData, projectMetadata);

        // Build summary
        var summary = BuildSummary(entries, projectMetadata);

        // Build chart data
        var chartData = BuildChartData(timeEntryData, overtimeData, request.Period, allProjectIds);

        return new ProjectsReportResponseDto
        {
            Period = request.Period,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            GeneratedAt = DateTime.UtcNow,
            Summary = summary,
            Entries = entries.OrderByDescending(e => e.TotalHoursWorked).ToList(),
            ChartData = chartData
        };
    }

    private async Task<List<TimeEntryProjectData>> GetTimeEntryData(
        DateTime startDate, DateTime endDate,
        ProjectsReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var query = _dbContext.TimeEntries
            .AsNoTracking()
            .Include(te => te.User)
            .Include(te => te.Task)
            .Where(te => te.Date >= startDate && te.Date <= endDate)
            .AsQueryable();

        if (request.ProjectIds != null && request.ProjectIds.Count > 0)
        {
            query = query.Where(te => request.ProjectIds.Contains(te.Task.ProjectId));
        }

        return await query
            .Select(te => new TimeEntryProjectData
            {
                ProjectId = te.Task != null ? te.Task.ProjectId : "Unknown",
                ProjectName = te.Task != null ? te.Task.ProjectName : "Unknown",
                UserId = te.UserId,
                UserName = te.User != null ? te.User.DisplayName : "Unknown",
                Date = te.Date,
                Hours = te.Hours
            })
            .ToListAsync(cancellationToken);
    }

    private async Task<List<OvertimeProjectData>> GetOvertimeData(
        DateTime startDate, DateTime endDate,
        ProjectsReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var query = _dbContext.OvertimeRequests
            .AsNoTracking()
            .Include(r => r.Requester)
            .Where(r => r.Status != RequestStatus.Draft && r.Status != RequestStatus.Cancelled)
            .AsQueryable();

        // Date filtering based on effective date per status (same as OvertimeReportService)
        query = query.Where(r =>
            (r.Status == RequestStatus.ApprovedGM && r.GMDecisionAt != null && r.GMDecisionAt.Value >= startDate && r.GMDecisionAt.Value <= endDate) ||
            (r.Status == RequestStatus.DeniedGM && r.GMDecisionAt != null && r.GMDecisionAt.Value >= startDate && r.GMDecisionAt.Value <= endDate) ||
            (r.Status == RequestStatus.DeniedPM && r.PMDecisionAt != null && r.PMDecisionAt.Value >= startDate && r.PMDecisionAt.Value <= endDate) ||
            (r.Status == RequestStatus.PendingPM && r.RequestedAt >= startDate && r.RequestedAt <= endDate) ||
            (r.Status == RequestStatus.PendingGM && r.RequestedAt >= startDate && r.RequestedAt <= endDate) ||
            (r.Status == RequestStatus.ApprovedPM && r.RequestedAt >= startDate && r.RequestedAt <= endDate)
        );

        if (request.ProjectIds != null && request.ProjectIds.Count > 0)
        {
            query = query.Where(r => request.ProjectIds.Contains(r.ProjectId));
        }

        return await query
            .Select(r => new OvertimeProjectData
            {
                ProjectId = r.ProjectId,
                ProjectName = r.ProjectName,
                RequesterId = r.RequesterId,
                RequesterName = r.Requester != null ? r.Requester.DisplayName : "Unknown",
                EstimatedHours = r.EstimatedHours,
                Status = r.Status,
                RequestedAt = r.RequestedAt,
                GMDecisionAt = r.GMDecisionAt,
                PMDecisionAt = r.PMDecisionAt
            })
            .ToListAsync(cancellationToken);
    }

    private async Task<Dictionary<string, ProjectMeta>> GetProjectMetadata(CancellationToken cancellationToken)
    {
        var projects = await _dbContext.Projects
            .AsNoTracking()
            .Include(p => p.ProjectManager)
            .ToListAsync(cancellationToken);

        return projects.ToDictionary(
            p => p.ProjectCode,
            p => new ProjectMeta
            {
                ProjectCode = p.ProjectCode,
                ProjectDescription = p.ProjectDescription,
                PMName = p.ProjectManager?.DisplayName,
                IsActive = p.IsActive,
                IsArchived = p.IsArchived
            });
    }

    private static List<ProjectsReportEntryDto> BuildEntries(
        List<string> projectIds,
        List<TimeEntryProjectData> timeEntryData,
        List<OvertimeProjectData> overtimeData,
        Dictionary<string, ProjectMeta> projectMetadata)
    {
        var entries = new List<ProjectsReportEntryDto>();

        foreach (var projectId in projectIds)
        {
            var timeEntries = timeEntryData.Where(t => t.ProjectId == projectId).ToList();
            var overtimeEntries = overtimeData.Where(o => o.ProjectId == projectId).ToList();
            var meta = projectMetadata.GetValueOrDefault(projectId);

            // Get project name from time entries, overtime data, or metadata
            var projectName = meta?.ProjectDescription
                ?? timeEntries.FirstOrDefault()?.ProjectName
                ?? overtimeEntries.FirstOrDefault()?.ProjectName
                ?? projectId;

            var totalHoursWorked = timeEntries.Sum(t => t.Hours);
            var teamMembers = timeEntries.Select(t => t.UserId).Distinct().Count();
            var overtimeRequestCount = overtimeEntries.Count;
            var totalOvertimeHours = overtimeEntries.Sum(o => o.EstimatedHours);

            var approved = overtimeEntries.Count(o => o.Status == RequestStatus.ApprovedGM);
            var denied = overtimeEntries.Count(o => o.Status == RequestStatus.DeniedPM || o.Status == RequestStatus.DeniedGM);
            var decided = approved + denied;
            var approvalRate = decided > 0 ? Math.Round((double)approved / decided * 100, 1) : 0;

            // Top 5 contributors by hours
            var topContributors = timeEntries
                .GroupBy(t => new { t.UserId, t.UserName })
                .Select(g => new ProjectContributorDto
                {
                    UserName = g.Key.UserName,
                    Hours = g.Sum(t => t.Hours)
                })
                .OrderByDescending(c => c.Hours)
                .Take(5)
                .ToList();

            entries.Add(new ProjectsReportEntryDto
            {
                ProjectId = projectId,
                ProjectName = projectName,
                PMName = meta?.PMName,
                IsActive = meta?.IsActive ?? true,
                TotalHoursWorked = totalHoursWorked,
                TeamMemberCount = teamMembers,
                OvertimeRequestCount = overtimeRequestCount,
                TotalOvertimeHours = totalOvertimeHours,
                ApprovalRate = approvalRate,
                TopContributors = topContributors
            });
        }

        return entries;
    }

    private static ProjectsReportSummaryDto BuildSummary(
        List<ProjectsReportEntryDto> entries,
        Dictionary<string, ProjectMeta> projectMetadata)
    {
        var totalProjects = entries.Count;
        var activeProjects = entries.Count(e => e.IsActive);
        var allTeamMembers = entries.Sum(e => e.TeamMemberCount);
        var totalHours = entries.Sum(e => e.TotalHoursWorked);
        var totalOvertimeHours = entries.Sum(e => e.TotalOvertimeHours);
        var avgHoursPerProject = totalProjects > 0 ? totalHours / totalProjects : 0;

        return new ProjectsReportSummaryDto
        {
            TotalProjects = totalProjects,
            ActiveProjects = activeProjects,
            TotalTeamMembers = allTeamMembers,
            TotalHoursWorked = totalHours,
            TotalOvertimeHours = totalOvertimeHours,
            AverageHoursPerProject = Math.Round(avgHoursPerProject, 2)
        };
    }

    private ProjectsReportChartDataDto BuildChartData(
        List<TimeEntryProjectData> timeEntryData,
        List<OvertimeProjectData> overtimeData,
        string period,
        List<string> projectIds)
    {
        // Top 10 projects by hours (horizontal bar chart)
        var hoursDistribution = timeEntryData
            .Where(t => projectIds.Contains(t.ProjectId))
            .GroupBy(t => new { t.ProjectId, t.ProjectName })
            .Select(g => new ProjectHoursDistributionDto
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                TotalHours = g.Sum(t => t.Hours),
                TeamMemberCount = g.Select(t => t.UserId).Distinct().Count()
            })
            .OrderByDescending(p => p.TotalHours)
            .Take(10)
            .ToList();

        // Hours over time (bar chart)
        var hoursOverTime = GetHoursOverTime(
            timeEntryData.Where(t => projectIds.Contains(t.ProjectId)).ToList(),
            period);

        // Top 10 projects by overtime hours (horizontal bar chart)
        var overtimeByProject = overtimeData
            .Where(o => projectIds.Contains(o.ProjectId))
            .GroupBy(o => new { o.ProjectId, o.ProjectName })
            .Select(g => new ProjectOvertimeDistributionDto
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                TotalOvertimeHours = g.Sum(o => o.EstimatedHours),
                RequestCount = g.Count()
            })
            .OrderByDescending(p => p.TotalOvertimeHours)
            .Take(10)
            .ToList();

        return new ProjectsReportChartDataDto
        {
            HoursDistribution = hoursDistribution,
            HoursOverTime = hoursOverTime,
            OvertimeByProject = overtimeByProject
        };
    }

    private List<ProjectTimeSeriesPointDto> GetHoursOverTime(List<TimeEntryProjectData> data, string period)
    {
        return period.ToLower() switch
        {
            "day" => data
                .GroupBy(d => d.Date.Date)
                .Select(g => new ProjectTimeSeriesPointDto
                {
                    Label = g.Key.ToString("yyyy-MM-dd"),
                    Date = g.Key,
                    TotalHours = g.Sum(d => d.Hours),
                    ProjectCount = g.Select(d => d.ProjectId).Distinct().Count()
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "week" => data
                .GroupBy(d => new { Year = DateTimeUtilities.GetIso8601Year(d.Date), Week = DateTimeUtilities.GetIso8601WeekOfYear(d.Date) })
                .Select(g => new ProjectTimeSeriesPointDto
                {
                    Label = $"W{g.Key.Week}",
                    Date = DateTimeUtilities.FirstDateOfWeek(g.Key.Year, g.Key.Week),
                    TotalHours = g.Sum(d => d.Hours),
                    ProjectCount = g.Select(d => d.ProjectId).Distinct().Count()
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "month" => data
                .GroupBy(d => new { Year = d.Date.Year, Month = d.Date.Month })
                .Select(g => new ProjectTimeSeriesPointDto
                {
                    Label = $"{g.Key.Year}-{g.Key.Month:D2}",
                    Date = new DateTime(g.Key.Year, g.Key.Month, 1),
                    TotalHours = g.Sum(d => d.Hours),
                    ProjectCount = g.Select(d => d.ProjectId).Distinct().Count()
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "year" => data
                .GroupBy(d => d.Date.Year)
                .Select(g => new ProjectTimeSeriesPointDto
                {
                    Label = g.Key.ToString(),
                    Date = new DateTime(g.Key, 1, 1),
                    TotalHours = g.Sum(d => d.Hours),
                    ProjectCount = g.Select(d => d.ProjectId).Distinct().Count()
                })
                .OrderBy(p => p.Date)
                .ToList(),

            _ => new List<ProjectTimeSeriesPointDto>()
        };
    }

    // Internal data classes
    private class TimeEntryProjectData
    {
        public string ProjectId { get; set; } = string.Empty;
        public string ProjectName { get; set; } = string.Empty;
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public decimal Hours { get; set; }
    }

    private class OvertimeProjectData
    {
        public string ProjectId { get; set; } = string.Empty;
        public string ProjectName { get; set; } = string.Empty;
        public int RequesterId { get; set; }
        public string RequesterName { get; set; } = string.Empty;
        public decimal EstimatedHours { get; set; }
        public RequestStatus Status { get; set; }
        public DateTime RequestedAt { get; set; }
        public DateTime? GMDecisionAt { get; set; }
        public DateTime? PMDecisionAt { get; set; }
    }

    private class ProjectMeta
    {
        public string ProjectCode { get; set; } = string.Empty;
        public string ProjectDescription { get; set; } = string.Empty;
        public string? PMName { get; set; }
        public bool IsActive { get; set; }
        public bool IsArchived { get; set; }
    }
}
