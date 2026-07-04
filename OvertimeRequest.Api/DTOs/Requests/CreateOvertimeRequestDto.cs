namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// DTO for creating a new overtime request
/// </summary>
public class CreateOvertimeRequestDto
{
    /// <summary>
    /// User ID creating the request (temporary - will come from auth later)
    /// </summary>
    public int RequesterId { get; set; }

    /// <summary>
    /// External project identifier
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name (denormalized for reporting)
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Employee's justification for overtime
    /// </summary>
    public string UserReason { get; set; } = string.Empty;

    /// <summary>
    /// Estimated overtime hours
    /// </summary>
    public decimal EstimatedHours { get; set; }

    /// <summary>
    /// Actual overtime hours (optional - can be filled by employee before submission)
    /// </summary>
    public decimal? ActualHours { get; set; }

    /// <summary>
    /// ID of the General Manager selected by the user for approval.
    /// Nullable to allow saving drafts without a GM selection.
    /// </summary>
    public int? GMId { get; set; }
}
