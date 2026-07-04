namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for creating a new time entry
/// </summary>
public class CreateTimeEntryDto
{
    /// <summary>
    /// Task ID this entry belongs to
    /// </summary>
    public int TaskId { get; set; }

    /// <summary>
    /// Date the time was worked
    /// </summary>
    public DateTime Date { get; set; }

    /// <summary>
    /// Hours worked
    /// </summary>
    public decimal Hours { get; set; }

    /// <summary>
    /// Optional notes about the work done
    /// </summary>
    public string? Notes { get; set; }
}
