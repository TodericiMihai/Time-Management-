namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for time tracking statistics
/// </summary>
public class TimeTrackingStatsDto
{
    /// <summary>
    /// Total number of tasks
    /// </summary>
    public int TotalTasks { get; set; }

    /// <summary>
    /// Number of active (non-archived) tasks
    /// </summary>
    public int ActiveTasks { get; set; }

    /// <summary>
    /// Number of archived tasks
    /// </summary>
    public int ArchivedTasks { get; set; }

    /// <summary>
    /// Number of projects with tasks
    /// </summary>
    public int TotalProjects { get; set; }

    /// <summary>
    /// Total estimated hours across all tasks
    /// </summary>
    public decimal TotalEstimatedHours { get; set; }

    /// <summary>
    /// Total actual hours worked across all tasks
    /// </summary>
    public decimal TotalActualHours { get; set; }

    /// <summary>
    /// Total hours worked today
    /// </summary>
    public decimal TotalHoursToday { get; set; }

    /// <summary>
    /// Total hours worked this week
    /// </summary>
    public decimal TotalHoursThisWeek { get; set; }

    /// <summary>
    /// Total hours worked this month
    /// </summary>
    public decimal TotalHoursThisMonth { get; set; }

    /// <summary>
    /// Estimated hours for active (non-archived) tasks
    /// </summary>
    public decimal ActiveEstimatedHours { get; set; }

    /// <summary>
    /// Actual hours for active (non-archived) tasks
    /// </summary>
    public decimal ActiveActualHours { get; set; }

    /// <summary>
    /// Estimated hours for archived tasks
    /// </summary>
    public decimal ArchivedEstimatedHours { get; set; }

    /// <summary>
    /// Actual hours for archived tasks
    /// </summary>
    public decimal ArchivedActualHours { get; set; }

    /// <summary>
    /// Number of distinct team members
    /// </summary>
    public int TeamMemberCount { get; set; }

    /// <summary>
    /// List of team members
    /// </summary>
    public List<TeamMemberDto> TeamMembers { get; set; } = new();

    /// <summary>
    /// Breakdown by project
    /// </summary>
    public List<ProjectTimeDto> ProjectBreakdown { get; set; } = new();
}

/// <summary>
/// DTO for project time breakdown
/// </summary>
public class ProjectTimeDto
{
    /// <summary>
    /// Project ID
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Number of tasks in this project
    /// </summary>
    public int TaskCount { get; set; }

    /// <summary>
    /// Total hours worked on this project
    /// </summary>
    public decimal TotalHours { get; set; }

    /// <summary>
    /// Total estimated hours for this project
    /// </summary>
    public decimal EstimatedHours { get; set; }

    /// <summary>
    /// True when every task under this project is archived
    /// </summary>
    public bool IsArchived { get; set; }
}

/// <summary>
/// DTO for team member information
/// </summary>
public class TeamMemberDto
{
    /// <summary>
    /// User ID
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// User display name
    /// </summary>
    public string UserName { get; set; } = string.Empty;
}
