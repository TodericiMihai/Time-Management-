namespace OvertimeRequest.Api.DTOs.Reports;

// ==================== Request ====================

public class ProjectsReportRequestDto
{
    public string Period { get; set; } = "month"; // "day" | "week" | "month" | "year"
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public List<string>? ProjectIds { get; set; }
    public string? Status { get; set; } // "Active" | "Archived" | "All"
}

// ==================== Response ====================

public class ProjectsReportResponseDto
{
    public string Period { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public DateTime GeneratedAt { get; set; }
    public ProjectsReportSummaryDto Summary { get; set; } = new();
    public List<ProjectsReportEntryDto> Entries { get; set; } = new();
    public ProjectsReportChartDataDto ChartData { get; set; } = new();
}

// ==================== Summary ====================

public class ProjectsReportSummaryDto
{
    public int TotalProjects { get; set; }
    public int ActiveProjects { get; set; }
    public int TotalTeamMembers { get; set; }
    public decimal TotalHoursWorked { get; set; }
    public decimal TotalOvertimeHours { get; set; }
    public decimal AverageHoursPerProject { get; set; }
}

// ==================== Entry ====================

public class ProjectsReportEntryDto
{
    public string ProjectId { get; set; } = string.Empty;
    public string ProjectName { get; set; } = string.Empty;
    public string? PMName { get; set; }
    public bool IsActive { get; set; }
    public decimal TotalHoursWorked { get; set; }
    public int TeamMemberCount { get; set; }
    public int OvertimeRequestCount { get; set; }
    public decimal TotalOvertimeHours { get; set; }
    public double ApprovalRate { get; set; }
    public List<ProjectContributorDto> TopContributors { get; set; } = new();
}

public class ProjectContributorDto
{
    public string UserName { get; set; } = string.Empty;
    public decimal Hours { get; set; }
}

// ==================== Chart Data ====================

public class ProjectsReportChartDataDto
{
    public List<ProjectHoursDistributionDto> HoursDistribution { get; set; } = new();
    public List<ProjectTimeSeriesPointDto> HoursOverTime { get; set; } = new();
    public List<ProjectOvertimeDistributionDto> OvertimeByProject { get; set; } = new();
}

public class ProjectHoursDistributionDto
{
    public string ProjectId { get; set; } = string.Empty;
    public string ProjectName { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
    public int TeamMemberCount { get; set; }
}

public class ProjectTimeSeriesPointDto
{
    public string Label { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public decimal TotalHours { get; set; }
    public int ProjectCount { get; set; }
}

public class ProjectOvertimeDistributionDto
{
    public string ProjectId { get; set; } = string.Empty;
    public string ProjectName { get; set; } = string.Empty;
    public decimal TotalOvertimeHours { get; set; }
    public int RequestCount { get; set; }
}
