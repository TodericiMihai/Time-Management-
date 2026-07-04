using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for task summary (lightweight version for lists)
/// </summary>
public class TaskSummaryDto
{
    /// <summary>
    /// Task ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// User ID who owns this task
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// User name who owns this task
    /// </summary>
    public string UserName { get; set; } = string.Empty;

    /// <summary>
    /// Project ID
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Task name
    /// </summary>
    public string TaskName { get; set; } = string.Empty;

    /// <summary>
    /// Task description
    /// </summary>
    public string? Description { get; set; }

    /// <summary>
    /// Task start date
    /// </summary>
    public DateTime StartDate { get; set; }

    /// <summary>
    /// Task end date
    /// </summary>
    public DateTime EndDate { get; set; }

    /// <summary>
    /// Estimated hours
    /// </summary>
    public decimal EstimatedHours { get; set; }

    /// <summary>
    /// Actual hours worked
    /// </summary>
    public decimal ActualHours { get; set; }

    /// <summary>
    /// Remaining hours (calculated)
    /// </summary>
    public decimal HoursRemaining => Math.Max(0, EstimatedHours - ActualHours);

    /// <summary>
    /// Percent complete (calculated)
    /// </summary>
    public decimal PercentComplete => EstimatedHours > 0 ? (ActualHours / EstimatedHours) * 100 : 0;

    /// <summary>
    /// Whether the task is archived
    /// </summary>
    public bool IsArchived { get; set; }

    /// <summary>
    /// Current workflow status of the task
    /// </summary>
    public TaskStatusEnum Status { get; set; }

    /// <summary>
    /// Human-readable status display (e.g., "To Do", "In Progress", "Completed")
    /// </summary>
    public string StatusDisplay { get; set; } = string.Empty;

    /// <summary>
    /// Priority level of the task
    /// </summary>
    public TaskPriorityEnum Priority { get; set; }

    /// <summary>
    /// Human-readable priority display (e.g., "Low", "Medium", "High", "Critical")
    /// </summary>
    public string PriorityDisplay { get; set; } = string.Empty;
}
