using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.DTOs.Workload;

/// <summary>
/// Response DTO containing workload information for a user over a specified period
/// </summary>
public class WorkloadResponseDto
{
    /// <summary>
    /// The user ID for whom the workload was calculated
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// The user's full name
    /// </summary>
    public string UserName { get; set; } = string.Empty;

    /// <summary>
    /// Start date of the selected period
    /// </summary>
    public DateTime PeriodStart { get; set; }

    /// <summary>
    /// End date of the selected period
    /// </summary>
    public DateTime PeriodEnd { get; set; }

    /// <summary>
    /// Number of work days (Mon-Fri) in the selected period
    /// </summary>
    public int WorkDaysInPeriod { get; set; }

    /// <summary>
    /// Expected capacity hours (WorkDaysInPeriod * 8 hours)
    /// </summary>
    public decimal ExpectedCapacityHours { get; set; }

    /// <summary>
    /// Total distributed workload hours calculated from overlapping tasks
    /// </summary>
    public decimal DistributedWorkloadHours { get; set; }

    /// <summary>
    /// Utilization percentage ((DistributedWorkloadHours / ExpectedCapacityHours) * 100)
    /// </summary>
    public decimal UtilizationPercentage { get; set; }

    /// <summary>
    /// Overview of active tasks by priority
    /// </summary>
    public TaskOverviewDto TaskOverview { get; set; } = new();

    /// <summary>
    /// List of tasks that overlap with the selected period
    /// </summary>
    public List<WorkloadTaskDto> Tasks { get; set; } = new();
}

/// <summary>
/// Summary of active tasks by priority for the workload view
/// </summary>
public class TaskOverviewDto
{
    /// <summary>
    /// Total number of active tasks overlapping with the period
    /// </summary>
    public int TotalActiveTasks { get; set; }

    /// <summary>
    /// Number of critical priority tasks
    /// </summary>
    public int CriticalCount { get; set; }

    /// <summary>
    /// Number of high priority tasks
    /// </summary>
    public int HighCount { get; set; }

    /// <summary>
    /// Number of medium priority tasks
    /// </summary>
    public int MediumCount { get; set; }

    /// <summary>
    /// Number of low priority tasks
    /// </summary>
    public int LowCount { get; set; }
}

/// <summary>
/// Task information for workload calculation with distributed hours
/// </summary>
public class WorkloadTaskDto
{
    /// <summary>
    /// Task ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Task name
    /// </summary>
    public string TaskName { get; set; } = string.Empty;

    /// <summary>
    /// Project ID
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Current workflow status of the task
    /// </summary>
    public TaskStatusEnum Status { get; set; }

    /// <summary>
    /// Human-readable status display (e.g., "To Do", "In Progress")
    /// </summary>
    public string StatusDisplay { get; set; } = string.Empty;

    /// <summary>
    /// Priority level of the task
    /// </summary>
    public TaskPriorityEnum Priority { get; set; }

    /// <summary>
    /// Human-readable priority display (e.g., "Low", "High", "Critical")
    /// </summary>
    public string PriorityDisplay { get; set; } = string.Empty;

    /// <summary>
    /// Task start date
    /// </summary>
    public DateTime StartDate { get; set; }

    /// <summary>
    /// Task end date
    /// </summary>
    public DateTime EndDate { get; set; }

    /// <summary>
    /// Total estimated hours for the task
    /// </summary>
    public decimal EstimatedHours { get; set; }

    /// <summary>
    /// Distributed hours that fall within the selected period
    /// </summary>
    public decimal DistributedHoursInPeriod { get; set; }

    /// <summary>
    /// Number of days the task overlaps with the selected period
    /// </summary>
    public int OverlapDays { get; set; }
}
