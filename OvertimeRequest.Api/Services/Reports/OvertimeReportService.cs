using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Reports;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Requests;

namespace OvertimeRequest.Api.Services.Reports;

public class OvertimeReportService : IOvertimeReportService
{
    private readonly OvertimeDbContext _dbContext;
    private readonly ILogger<OvertimeReportService> _logger;

    public OvertimeReportService(
        OvertimeDbContext dbContext,
        ILogger<OvertimeReportService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<OvertimeReportResponseDto> GenerateReportAsync(
        OvertimeReportRequestDto request,
        CancellationToken cancellationToken = default)
    {
        _logger.LogInformation(
            "Generating overtime report for period {Period} from {Start} to {End}",
            request.Period, request.StartDate, request.EndDate);

        var query = BuildBaseQuery(request);

        var rawData = await query
            .Select(r => new OvertimeRequestData
            {
                Id = r.Id,
                RequesterId = r.RequesterId,
                RequesterName = r.Requester != null ? r.Requester.DisplayName : "Unknown",
                ProjectId = r.ProjectId,
                ProjectName = r.ProjectName,
                UserReason = r.UserReason,
                EstimatedHours = r.EstimatedHours,
                ActualHours = r.ActualHours,
                PMId = r.PMId,
                PMName = r.PM != null ? r.PM.DisplayName : null,
                PMReason = r.PMReason,
                PMDecisionAt = r.PMDecisionAt,
                GMId = r.GMId,
                GMName = r.GM != null ? r.GM.DisplayName : null,
                GMReason = r.GMReason,
                GMDecisionAt = r.GMDecisionAt,
                RequestedAt = r.RequestedAt,
                Status = r.Status
            })
            .ToListAsync(cancellationToken);

        var entries = rawData.Select(MapToEntry).ToList();
        var summary = BuildSummary(rawData);
        var chartData = BuildChartData(rawData, request.Period);

        return new OvertimeReportResponseDto
        {
            Period = request.Period,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            GeneratedAt = DateTime.UtcNow,
            Summary = summary,
            Entries = entries,
            ChartData = chartData
        };
    }

    private IQueryable<DataAccess.Entities.Requests.OvertimeRequest> BuildBaseQuery(OvertimeReportRequestDto request)
    {
        var startDate = DateTime.SpecifyKind(request.StartDate.Date, DateTimeKind.Utc);
        var endDate = DateTime.SpecifyKind(request.EndDate.Date, DateTimeKind.Utc);

        var query = _dbContext.OvertimeRequests
            .AsNoTracking()
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .Where(r => r.Status != RequestStatus.Draft && r.Status != RequestStatus.Cancelled)
            .AsQueryable();

        // Date filtering based on effective date per status
        query = query.Where(r =>
            // ApprovedGM / DeniedGM -> filter by GMDecisionAt
            (r.Status == RequestStatus.ApprovedGM && r.GMDecisionAt != null && r.GMDecisionAt.Value >= startDate && r.GMDecisionAt.Value <= endDate) ||
            (r.Status == RequestStatus.DeniedGM && r.GMDecisionAt != null && r.GMDecisionAt.Value >= startDate && r.GMDecisionAt.Value <= endDate) ||
            // DeniedPM -> filter by PMDecisionAt
            (r.Status == RequestStatus.DeniedPM && r.PMDecisionAt != null && r.PMDecisionAt.Value >= startDate && r.PMDecisionAt.Value <= endDate) ||
            // PendingPM / PendingGM / ApprovedPM -> filter by RequestedAt
            (r.Status == RequestStatus.PendingPM && r.RequestedAt >= startDate && r.RequestedAt <= endDate) ||
            (r.Status == RequestStatus.PendingGM && r.RequestedAt >= startDate && r.RequestedAt <= endDate) ||
            (r.Status == RequestStatus.ApprovedPM && r.RequestedAt >= startDate && r.RequestedAt <= endDate)
        );

        // Optional user filter
        if (request.UserIds != null && request.UserIds.Count > 0)
        {
            query = query.Where(r => request.UserIds.Contains(r.RequesterId));
        }
        else if (request.UserId.HasValue)
        {
            query = query.Where(r => r.RequesterId == request.UserId.Value);
        }

        // Optional project filter
        if (request.ProjectIds != null && request.ProjectIds.Count > 0)
        {
            query = query.Where(r => request.ProjectIds.Contains(r.ProjectId));
        }
        else if (!string.IsNullOrEmpty(request.ProjectId))
        {
            query = query.Where(r => r.ProjectId == request.ProjectId);
        }

        // Optional status group filter
        if (!string.IsNullOrEmpty(request.Status) && request.Status != "All")
        {
            query = request.Status switch
            {
                "Approved" => query.Where(r => r.Status == RequestStatus.ApprovedGM),
                "Denied" => query.Where(r => r.Status == RequestStatus.DeniedPM || r.Status == RequestStatus.DeniedGM),
                "Pending" => query.Where(r => r.Status == RequestStatus.PendingPM || r.Status == RequestStatus.PendingGM || r.Status == RequestStatus.ApprovedPM),
                _ => query
            };
        }

        return query;
    }

    private static OvertimeReportEntryDto MapToEntry(OvertimeRequestData data)
    {
        var effectiveDate = GetEffectiveDate(data);
        var turnaroundDays = GetTurnaroundDays(data);
        var deniedBy = GetDeniedBy(data);

        return new OvertimeReportEntryDto
        {
            Id = data.Id,
            RequesterId = data.RequesterId,
            RequesterName = data.RequesterName,
            ProjectId = data.ProjectId,
            ProjectName = data.ProjectName,
            UserReason = data.UserReason,
            EstimatedHours = data.EstimatedHours,
            ActualHours = data.ActualHours,
            HoursVariance = data.ActualHours.HasValue ? data.ActualHours.Value - data.EstimatedHours : null,
            PMName = data.PMName,
            PMReason = data.PMReason,
            PMDecisionAt = data.PMDecisionAt,
            GMName = data.GMName,
            GMReason = data.GMReason,
            GMDecisionAt = data.GMDecisionAt,
            RequestedAt = data.RequestedAt,
            Status = data.Status.ToString(),
            TurnaroundDays = turnaroundDays,
            DeniedBy = deniedBy
        };
    }

    private static DateTime GetEffectiveDate(OvertimeRequestData data)
    {
        return data.Status switch
        {
            RequestStatus.ApprovedGM => data.GMDecisionAt ?? data.RequestedAt,
            RequestStatus.DeniedGM => data.GMDecisionAt ?? data.RequestedAt,
            RequestStatus.DeniedPM => data.PMDecisionAt ?? data.RequestedAt,
            _ => data.RequestedAt
        };
    }

    private static double? GetTurnaroundDays(OvertimeRequestData data)
    {
        DateTime? decisionDate = data.Status switch
        {
            RequestStatus.ApprovedGM => data.GMDecisionAt,
            RequestStatus.DeniedGM => data.GMDecisionAt,
            RequestStatus.DeniedPM => data.PMDecisionAt,
            _ => null
        };

        if (decisionDate.HasValue)
        {
            return (decisionDate.Value - data.RequestedAt).TotalDays;
        }

        return null;
    }

    private static string? GetDeniedBy(OvertimeRequestData data)
    {
        return data.Status switch
        {
            RequestStatus.DeniedPM => "PM",
            RequestStatus.DeniedGM => "GM",
            _ => null
        };
    }

    private static OvertimeReportSummaryDto BuildSummary(List<OvertimeRequestData> data)
    {
        var total = data.Count;
        var approved = data.Count(d => d.Status == RequestStatus.ApprovedGM);
        var denied = data.Count(d => d.Status == RequestStatus.DeniedPM || d.Status == RequestStatus.DeniedGM);
        var pending = data.Count(d => d.Status == RequestStatus.PendingPM || d.Status == RequestStatus.PendingGM || d.Status == RequestStatus.ApprovedPM);

        var totalEstimatedHours = data.Sum(d => d.EstimatedHours);
        var totalApprovedHours = data
            .Where(d => d.Status == RequestStatus.ApprovedGM)
            .Sum(d => d.ActualHours ?? d.EstimatedHours);

        var turnaroundEntries = data
            .Where(d => d.Status == RequestStatus.ApprovedGM || d.Status == RequestStatus.DeniedGM || d.Status == RequestStatus.DeniedPM)
            .Select(d => GetTurnaroundDays(d))
            .Where(t => t.HasValue)
            .Select(t => t!.Value)
            .ToList();

        var avgTurnaround = turnaroundEntries.Count > 0 ? turnaroundEntries.Average() : 0;

        var decided = approved + denied;
        var approvalRate = decided > 0 ? (double)approved / decided * 100 : 0;

        return new OvertimeReportSummaryDto
        {
            TotalRequests = total,
            ApprovedRequests = approved,
            DeniedRequests = denied,
            PendingRequests = pending,
            TotalEstimatedHours = totalEstimatedHours,
            TotalApprovedHours = totalApprovedHours,
            AverageTurnaroundDays = Math.Round(avgTurnaround, 1),
            ApprovalRate = Math.Round(approvalRate, 1)
        };
    }

    private OvertimeReportChartDataDto BuildChartData(List<OvertimeRequestData> data, string period)
    {
        // Status distribution (pie chart)
        var statusDistribution = data
            .GroupBy(d => d.Status)
            .Select(g => new StatusDistributionDto
            {
                Status = g.Key.ToString(),
                Count = g.Count()
            })
            .OrderByDescending(s => s.Count)
            .ToList();

        // Overtime over time (bar chart)
        var overtimeOverTime = GetOvertimeOverTime(data, period);

        // Top 10 requesters (horizontal bar chart)
        var topRequesters = data
            .GroupBy(d => new { d.RequesterId, d.RequesterName })
            .Select(g => new TopRequesterDto
            {
                UserId = g.Key.RequesterId,
                UserName = g.Key.RequesterName,
                TotalOvertimeHours = g.Sum(d => d.EstimatedHours),
                RequestCount = g.Count()
            })
            .OrderByDescending(r => r.TotalOvertimeHours)
            .Take(10)
            .ToList();

        // Top 10 projects
        var topProjects = data
            .GroupBy(d => new { d.ProjectId, d.ProjectName })
            .Select(g => new TopProjectOvertimeDto
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                TotalOvertimeHours = g.Sum(d => d.EstimatedHours),
                RequestCount = g.Count()
            })
            .OrderByDescending(p => p.TotalOvertimeHours)
            .Take(10)
            .ToList();

        return new OvertimeReportChartDataDto
        {
            StatusDistribution = statusDistribution,
            OvertimeOverTime = overtimeOverTime,
            TopRequesters = topRequesters,
            TopProjects = topProjects
        };
    }

    private List<OvertimeTimeSeriesPointDto> GetOvertimeOverTime(List<OvertimeRequestData> data, string period)
    {
        return period.ToLower() switch
        {
            "day" => data
                .GroupBy(d => GetEffectiveDate(d).Date)
                .Select(g => new OvertimeTimeSeriesPointDto
                {
                    Label = g.Key.ToString("yyyy-MM-dd"),
                    Date = g.Key,
                    RequestCount = g.Count(),
                    TotalHours = g.Sum(d => d.EstimatedHours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "week" => data
                .GroupBy(d => new { Year = DateTimeUtilities.GetIso8601Year(GetEffectiveDate(d)), Week = DateTimeUtilities.GetIso8601WeekOfYear(GetEffectiveDate(d)) })
                .Select(g => new OvertimeTimeSeriesPointDto
                {
                    Label = $"W{g.Key.Week}",
                    Date = DateTimeUtilities.FirstDateOfWeek(g.Key.Year, g.Key.Week),
                    RequestCount = g.Count(),
                    TotalHours = g.Sum(d => d.EstimatedHours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "month" => data
                .GroupBy(d => new { Year = GetEffectiveDate(d).Year, Month = GetEffectiveDate(d).Month })
                .Select(g => new OvertimeTimeSeriesPointDto
                {
                    Label = $"{g.Key.Year}-{g.Key.Month:D2}",
                    Date = new DateTime(g.Key.Year, g.Key.Month, 1),
                    RequestCount = g.Count(),
                    TotalHours = g.Sum(d => d.EstimatedHours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            "year" => data
                .GroupBy(d => GetEffectiveDate(d).Year)
                .Select(g => new OvertimeTimeSeriesPointDto
                {
                    Label = g.Key.ToString(),
                    Date = new DateTime(g.Key, 1, 1),
                    RequestCount = g.Count(),
                    TotalHours = g.Sum(d => d.EstimatedHours)
                })
                .OrderBy(p => p.Date)
                .ToList(),

            _ => new List<OvertimeTimeSeriesPointDto>()
        };
    }

    private class OvertimeRequestData
    {
        public int Id { get; set; }
        public int RequesterId { get; set; }
        public string RequesterName { get; set; } = string.Empty;
        public string ProjectId { get; set; } = string.Empty;
        public string ProjectName { get; set; } = string.Empty;
        public string UserReason { get; set; } = string.Empty;
        public decimal EstimatedHours { get; set; }
        public decimal? ActualHours { get; set; }
        public int? PMId { get; set; }
        public string? PMName { get; set; }
        public string? PMReason { get; set; }
        public DateTime? PMDecisionAt { get; set; }
        public int? GMId { get; set; }
        public string? GMName { get; set; }
        public string? GMReason { get; set; }
        public DateTime? GMDecisionAt { get; set; }
        public DateTime RequestedAt { get; set; }
        public RequestStatus Status { get; set; }
    }
}
