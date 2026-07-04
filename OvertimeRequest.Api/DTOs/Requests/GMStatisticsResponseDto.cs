namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// Response DTO containing aggregated statistics for a GM's oversight (company-wide)
/// </summary>
public class GMStatisticsResponseDto
{
    /// <summary>
    /// Total number of active employees in the company
    /// </summary>
    public int TotalEmployees { get; set; }

    /// <summary>
    /// Number of requests pending GM approval
    /// </summary>
    public int PendingApprovals { get; set; }

    /// <summary>
    /// Total approved hours for current month (company-wide)
    /// </summary>
    public decimal ThisMonthTotalHours { get; set; }

    /// <summary>
    /// Number of active projects
    /// </summary>
    public int ActiveProjects { get; set; }

    /// <summary>
    /// Employee breakdown (top 5 by hours - company-wide)
    /// </summary>
    public List<EmployeeBreakdown> EmployeeBreakdowns { get; set; } = new();

    /// <summary>
    /// Project breakdown (top 5 by hours)
    /// </summary>
    public List<ProjectBreakdown> ProjectBreakdowns { get; set; } = new();
}

/// <summary>
/// Project breakdown statistics
/// </summary>
public class ProjectBreakdown
{
    /// <summary>
    /// Project ID
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project Name
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Number of requests for this project
    /// </summary>
    public int RequestCount { get; set; }

    /// <summary>
    /// Total hours for this project
    /// </summary>
    public decimal TotalHours { get; set; }

    /// <summary>
    /// Number of approved requests
    /// </summary>
    public int ApprovedCount { get; set; }
}
