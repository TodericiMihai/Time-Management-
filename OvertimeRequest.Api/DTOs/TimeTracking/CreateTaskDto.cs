using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for creating a new task
/// </summary>
public class CreateTaskDto
{
    /// <summary>
    /// Project ID from external Projects service
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Task name/description
    /// </summary>
    public string TaskName { get; set; } = string.Empty;

    /// <summary>
    /// Detailed description of the task
    /// </summary>
    public string? Description { get; set; }

    /// <summary>
    /// When the task starts
    /// </summary>
    public DateTime StartDate { get; set; }

    /// <summary>
    /// When the task should end
    /// </summary>
    public DateTime EndDate { get; set; }

    /// <summary>
    /// Estimated hours to complete the task
    /// </summary>
    public decimal EstimatedHours { get; set; }

    /// <summary>
    /// Optional task status (defaults to ToDo)
    /// </summary>
    public TaskStatusEnum? Status { get; set; }

    /// <summary>
    /// Optional task priority (defaults to Low)
    /// </summary>
    public TaskPriorityEnum? Priority { get; set; }
}
