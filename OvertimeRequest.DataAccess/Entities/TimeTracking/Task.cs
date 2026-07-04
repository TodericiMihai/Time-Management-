namespace OvertimeRequest.DataAccess.Entities.TimeTracking;

/// <summary>
/// Represents the workflow status of a task
/// </summary>
public enum TaskStatus
{
    /// <summary>Task not started (default)</summary>
    ToDo = 0,
    /// <summary>Task in progress</summary>
    InProgress = 1,
    /// <summary>Task completed (but not archived)</summary>
    Completed = 2
}

/// <summary>
/// Represents the priority level of a task
/// </summary>
public enum TaskPriority
{
    /// <summary>Can be deferred (default)</summary>
    Low = 0,
    /// <summary>Normal priority</summary>
    Medium = 1,
    /// <summary>Should be addressed soon</summary>
    High = 2,
    /// <summary>Urgent, needs immediate attention</summary>
    Critical = 3
}

/// <summary>
/// Represents a task within a project that tracks work activities
/// </summary>
public class Task
{
    /// <summary>
    /// Primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// The user who owns this task
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// Project ID from external Projects service
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name - denormalized for efficiency
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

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
    /// Actual hours worked (calculated from time entries)
    /// Denormalized for performance
    /// </summary>
    public decimal ActualHours { get; set; }

    /// <summary>
    /// Whether the task is archived (completed/inactive)
    /// </summary>
    public bool IsArchived { get; set; }

    /// <summary>
    /// When the task was created (UTC)
    /// </summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// When the task was last updated (UTC)
    /// </summary>
    public DateTime UpdatedAt { get; set; }

    /// <summary>
    /// When the task was archived (UTC)
    /// </summary>
    public DateTime? ArchivedAt { get; set; }

    /// <summary>
    /// Current workflow status of the task
    /// </summary>
    public TaskStatus Status { get; set; } = TaskStatus.ToDo;

    /// <summary>
    /// Priority level of the task
    /// </summary>
    public TaskPriority Priority { get; set; } = TaskPriority.Low;

    // Navigation properties

    /// <summary>
    /// The user who owns this task
    /// </summary>
    public Users.User User { get; set; } = null!;

    /// <summary>
    /// Time entries for this task
    /// </summary>
    public ICollection<TimeEntry> TimeEntries { get; set; } = new List<TimeEntry>();
}
