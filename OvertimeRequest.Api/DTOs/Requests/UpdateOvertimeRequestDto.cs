namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// DTO for updating an existing overtime request (Draft/PendingPM only)
/// </summary>
public class UpdateOvertimeRequestDto
{
    /// <summary>
    /// Employee's justification for overtime
    /// </summary>
    public string? UserReason { get; set; }

    /// <summary>
    /// Estimated overtime hours
    /// </summary>
    public decimal? EstimatedHours { get; set; }

    /// <summary>
    /// Actual overtime hours worked
    /// </summary>
    public decimal? ActualHours { get; set; }

    /// <summary>
    /// Updated General Manager ID. Allows changing GM while request is in Draft or PendingPM status.
    /// </summary>
    public int? GMId { get; set; }

    /// <summary>
    /// When true, clears the PM (direct-to-GM workflow).
    /// When false, re-resolves PM from the project (standard workflow).
    /// When null (not provided), PM is left unchanged.
    /// </summary>
    public bool? BypassPM { get; set; }
}
