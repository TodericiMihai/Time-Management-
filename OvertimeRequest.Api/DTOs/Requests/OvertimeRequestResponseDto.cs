using OvertimeRequest.Api.DTOs.Users;

namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// DTO for overtime request response
/// </summary>
public class OvertimeRequestResponseDto
{
    /// <summary>
    /// Request ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Requester user details
    /// </summary>
    public UserResponseDto Requester { get; set; } = null!;

    /// <summary>
    /// External project identifier
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Employee's justification
    /// </summary>
    public string UserReason { get; set; } = string.Empty;

    /// <summary>
    /// Estimated overtime hours
    /// </summary>
    public decimal EstimatedHours { get; set; }

    /// <summary>
    /// Actual hours worked (set by PM/GM)
    /// </summary>
    public decimal? ActualHours { get; set; }

    /// <summary>
    /// Assigned Project Manager
    /// </summary>
    public UserResponseDto? PM { get; set; }

    /// <summary>
    /// Assigned General Manager
    /// </summary>
    public UserResponseDto? GM { get; set; }

    /// <summary>
    /// Request creation timestamp
    /// </summary>
    public DateTime RequestedAt { get; set; }

    /// <summary>
    /// PM decision timestamp
    /// </summary>
    public DateTime? PMDecisionAt { get; set; }

    /// <summary>
    /// GM decision timestamp
    /// </summary>
    public DateTime? GMDecisionAt { get; set; }

    /// <summary>
    /// PM's decision reason
    /// </summary>
    public string? PMReason { get; set; }

    /// <summary>
    /// GM's decision reason
    /// </summary>
    public string? GMReason { get; set; }

    /// <summary>
    /// Current request status
    /// </summary>
    public string Status { get; set; } = string.Empty;

    /// <summary>
    /// Optimistic concurrency version
    /// </summary>
    public int Version { get; set; }

    /// <summary>
    /// Last update timestamp
    /// </summary>
    public DateTime LastUpdatedAt { get; set; }
}
