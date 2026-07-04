namespace OvertimeRequest.DataAccess.Entities.TimeTracking;

/// <summary>
/// Represents a daily time entry for a specific task
/// </summary>
public class TimeEntry
{
    /// <summary>
    /// Primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// The task this entry belongs to
    /// </summary>
    public int TaskId { get; set; }

    /// <summary>
    /// The user who logged this time
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// The date this time was worked (date only, no time component)
    /// </summary>
    public DateTime Date { get; set; }

    /// <summary>
    /// Hours worked on this date
    /// </summary>
    public decimal Hours { get; set; }

    /// <summary>
    /// Optional notes/comments about the work done
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// When this entry was created (UTC)
    /// </summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// When this entry was last updated (UTC)
    /// </summary>
    public DateTime UpdatedAt { get; set; }

    // Navigation properties

    /// <summary>
    /// The task this entry belongs to
    /// </summary>
    public Task Task { get; set; } = null!;

    /// <summary>
    /// The user who logged this time
    /// </summary>
    public Users.User User { get; set; } = null!;
}
