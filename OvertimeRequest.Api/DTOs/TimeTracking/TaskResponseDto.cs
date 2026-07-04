using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for task response with full details
/// </summary>
public class TaskResponseDto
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
    /// User name
    /// </summary>
    public string UserName { get; set; } = string.Empty;

    /// <summary>
    /// Project ID
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name (denormalized)
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Project code from external API
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Project description from external API
    /// </summary>
    public string ProjectDescription { get; set; } = string.Empty;

    /// <summary>
    /// Project start date from external API
    /// </summary>
    public DateTime? ProjectStartDate { get; set; }

    /// <summary>
    /// Project end date from external API
    /// </summary>
    public DateTime? ProjectEndDate { get; set; }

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

    /// <summary>
    /// When the task was created
    /// </summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// When the task was last updated
    /// </summary>
    public DateTime UpdatedAt { get; set; }

    /// <summary>
    /// When the task was archived
    /// </summary>
    public DateTime? ArchivedAt { get; set; }

    /// <summary>
    /// Recent time entries for this task
    /// </summary>
    public List<TimeEntryResponseDto> RecentTimeEntries { get; set; } = new();
}
