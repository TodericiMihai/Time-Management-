namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// Response DTO containing aggregated statistics for an employee's overtime requests
/// </summary>
public class EmployeeStatisticsResponseDto
{
    /// <summary>
    /// Total number of overtime requests
    /// </summary>
    public int TotalRequests { get; set; }

    /// <summary>
    /// Number of approved requests (ApprovedGM status)
    /// </summary>
    public int Approved { get; set; }

    /// <summary>
    /// Number of pending requests (PendingPM, PendingGM, ApprovedPM statuses)
    /// </summary>
    public int Pending { get; set; }

    /// <summary>
    /// Number of denied requests (DeniedPM, DeniedGM statuses)
    /// </summary>
    public int Denied { get; set; }

    /// <summary>
    /// Number of draft requests (Draft status)
    /// </summary>
    public int Drafts { get; set; }

    /// <summary>
    /// Total estimated hours across all requests
    /// </summary>
    public decimal TotalEstimatedHours { get; set; }

    /// <summary>
    /// Total actual hours across all completed requests
    /// </summary>
    public decimal TotalActualHours { get; set; }
}
