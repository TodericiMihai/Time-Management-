namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// Response DTO containing aggregated statistics for a PM's team
/// </summary>
public class PMStatisticsResponseDto
{
    /// <summary>
    /// Total number of team members reporting to this PM
    /// </summary>
    public int TotalTeamMembers { get; set; }

    /// <summary>
    /// Number of requests pending PM approval
    /// </summary>
    public int PendingApprovals { get; set; }

    /// <summary>
    /// Total approved hours for current month
    /// </summary>
    public decimal ThisMonthTotalHours { get; set; }

    /// <summary>
    /// Number of active projects for this PM's team
    /// </summary>
    public int ActiveProjects { get; set; }

    /// <summary>
    /// Breakdown by employee (top 5)
    /// </summary>
    public List<EmployeeBreakdown> EmployeeBreakdowns { get; set; } = new();

    /// <summary>
    /// Project breakdown (top 5 by hours)
    /// </summary>
    public List<ProjectBreakdown> ProjectBreakdowns { get; set; } = new();
}

/// <summary>
/// Employee breakdown statistics
/// </summary>
public class EmployeeBreakdown
{
    /// <summary>
    /// Employee ID
    /// </summary>
    public int EmployeeId { get; set; }

    /// <summary>
    /// Employee display name
    /// </summary>
    public string EmployeeName { get; set; } = string.Empty;

    /// <summary>
    /// Number of pending requests
    /// </summary>
    public int PendingCount { get; set; }

    /// <summary>
    /// Number of approved requests
    /// </summary>
    public int ApprovedCount { get; set; }

    /// <summary>
    /// Total hours across all requests (backward compatibility)
    /// </summary>
    public decimal TotalHours { get; set; }

    /// <summary>
    /// Total estimated hours from approved requests only
    /// </summary>
    public decimal TotalEstimatedHours { get; set; }

    /// <summary>
    /// Total approved hours (actual or estimated for approved requests)
    /// </summary>
    public decimal TotalApprovedHours { get; set; }
}
