namespace OvertimeRequest.Api.DTOs.Reports;

public class OvertimeReportRequestDto
{
    public string Period { get; set; } = "month";  // "day" | "week" | "month" | "year"
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int? UserId { get; set; }
    public List<int>? UserIds { get; set; }
    public string? ProjectId { get; set; }
    public List<string>? ProjectIds { get; set; }
    public string? Status { get; set; }             // "All" | "Approved" | "Denied" | "Pending"
}

public class OvertimeReportResponseDto
{
    public string Period { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public DateTime GeneratedAt { get; set; }
    public OvertimeReportSummaryDto Summary { get; set; } = new();
    public List<OvertimeReportEntryDto> Entries { get; set; } = new();
    public OvertimeReportChartDataDto ChartData { get; set; } = new();
}

public class OvertimeReportSummaryDto
{
    public int TotalRequests { get; set; }
    public int ApprovedRequests { get; set; }
    public int DeniedRequests { get; set; }
    public int PendingRequests { get; set; }
    public decimal TotalEstimatedHours { get; set; }
    public decimal TotalApprovedHours { get; set; }
    public double AverageTurnaroundDays { get; set; }
    public double ApprovalRate { get; set; }
}

public class OvertimeReportEntryDto
{
    public int Id { get; set; }
    public int RequesterId { get; set; }
    public string RequesterName { get; set; } = string.Empty;
    public string ProjectId { get; set; } = string.Empty;
    public string ProjectName { get; set; } = string.Empty;
    public string UserReason { get; set; } = string.Empty;
    public decimal EstimatedHours { get; set; }
    public decimal? ActualHours { get; set; }
    public decimal? HoursVariance { get; set; }
    public string? PMName { get; set; }
    public string? PMReason { get; set; }
    public DateTime? PMDecisionAt { get; set; }
    public string? GMName { get; set; }
    public string? GMReason { get; set; }
    public DateTime? GMDecisionAt { get; set; }
    public DateTime RequestedAt { get; set; }
    public string Status { get; set; } = string.Empty;
    public double? TurnaroundDays { get; set; }
    public string? DeniedBy { get; set; }
}

public class OvertimeReportChartDataDto
{
    public List<StatusDistributionDto> StatusDistribution { get; set; } = new();
    public List<OvertimeTimeSeriesPointDto> OvertimeOverTime { get; set; } = new();
    public List<TopRequesterDto> TopRequesters { get; set; } = new();
    public List<TopProjectOvertimeDto> TopProjects { get; set; } = new();
}

public class StatusDistributionDto
{
    public string Status { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class OvertimeTimeSeriesPointDto
{
    public string Label { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public int RequestCount { get; set; }
    public decimal TotalHours { get; set; }
}

public class TopRequesterDto
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public decimal TotalOvertimeHours { get; set; }
    public int RequestCount { get; set; }
}

public class TopProjectOvertimeDto
{
    public string ProjectId { get; set; } = string.Empty;
    public string ProjectName { get; set; } = string.Empty;
    public decimal TotalOvertimeHours { get; set; }
    public int RequestCount { get; set; }
}
