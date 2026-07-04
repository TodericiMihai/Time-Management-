using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for updating an existing task (all fields optional for partial updates)
/// </summary>
public class UpdateTaskDto
{
    /// <summary>
    /// Task name/description
    /// </summary>
    public string? TaskName { get; set; }

    /// <summary>
    /// Detailed description of the task
    /// </summary>
    public string? Description { get; set; }

    /// <summary>
    /// When the task starts
    /// </summary>
    public DateTime? StartDate { get; set; }

    /// <summary>
    /// When the task should end
    /// </summary>
    public DateTime? EndDate { get; set; }

    /// <summary>
    /// Estimated hours to complete the task
    /// </summary>
    public decimal? EstimatedHours { get; set; }

    /// <summary>
    /// Optional task status update (only task owner can update)
    /// </summary>
    public TaskStatusEnum? Status { get; set; }

    /// <summary>
    /// Optional task priority update (only task owner can update)
    /// </summary>
    public TaskPriorityEnum? Priority { get; set; }
}
