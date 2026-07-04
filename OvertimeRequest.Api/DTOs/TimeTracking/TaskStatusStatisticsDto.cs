namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for task status and priority statistics breakdown
/// </summary>
public class TaskStatusStatisticsDto
{
    /// <summary>
    /// Total number of tasks (excluding archived)
    /// </summary>
    public int TotalTasks { get; set; }

    /// <summary>
    /// Number of tasks with ToDo status
    /// </summary>
    public int ToDoCount { get; set; }

    /// <summary>
    /// Number of tasks with InProgress status
    /// </summary>
    public int InProgressCount { get; set; }

    /// <summary>
    /// Number of tasks with Completed status
    /// </summary>
    public int CompletedCount { get; set; }

    /// <summary>
    /// Number of tasks with Low priority
    /// </summary>
    public int LowPriorityCount { get; set; }

    /// <summary>
    /// Number of tasks with Medium priority
    /// </summary>
    public int MediumPriorityCount { get; set; }

    /// <summary>
    /// Number of tasks with High priority
    /// </summary>
    public int HighPriorityCount { get; set; }

    /// <summary>
    /// Number of tasks with Critical priority
    /// </summary>
    public int CriticalPriorityCount { get; set; }

    /// <summary>
    /// Matrix breakdown by status and priority.
    /// Key: Status name (e.g., "ToDo", "InProgress", "Completed")
    /// Value: Dictionary of priority name to count (e.g., {"Low": 5, "Medium": 3, "High": 2, "Critical": 1})
    /// </summary>
    public Dictionary<string, Dictionary<string, int>> StatusPriorityMatrix { get; set; } = new();
}
