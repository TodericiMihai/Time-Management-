namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for time entry response
/// </summary>
public class TimeEntryResponseDto
{
    /// <summary>
    /// Time entry ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Task ID
    /// </summary>
    public int TaskId { get; set; }

    /// <summary>
    /// Task name
    /// </summary>
    public string TaskName { get; set; } = string.Empty;

    /// <summary>
    /// User ID
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// User name
    /// </summary>
    public string UserName { get; set; } = string.Empty;

    /// <summary>
    /// Date the time was worked
    /// </summary>
    public DateTime Date { get; set; }

    /// <summary>
    /// Hours worked
    /// </summary>
    public decimal Hours { get; set; }

    /// <summary>
    /// Optional notes
    /// </summary>
    public string? Notes { get; set; }

    /// <summary>
    /// When the entry was created
    /// </summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// When the entry was last updated
    /// </summary>
    public DateTime UpdatedAt { get; set; }
}
