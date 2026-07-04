namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// DTO for PM/GM approval or denial decision
/// </summary>
public class ApprovalDecisionDto
{
    /// <summary>
    /// Decision reason (required for approval/denial)
    /// </summary>
    public string Reason { get; set; } = string.Empty;

    /// <summary>
    /// Actual hours worked (optional, can be set during approval)
    /// </summary>
    public decimal? ActualHours { get; set; }
}
