namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO for updating an existing time entry
/// </summary>
public class UpdateTimeEntryDto
{
    /// <summary>
    /// Hours worked
    /// </summary>
    public decimal Hours { get; set; }

    /// <summary>
    /// Optional notes about the work done
    /// </summary>
    public string? Notes { get; set; }
}
