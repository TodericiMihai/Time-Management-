namespace OvertimeRequest.DataAccess.Entities.Requests;

/// <summary>
/// Immutable audit log - tracks every change to an overtime request
/// </summary>
public class OvertimeRequestHistory
{
    /// <summary>
    /// Primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// ID of the overtime request this history entry belongs to
    /// </summary>
    public int RequestId { get; set; }

    /// <summary>
    /// ID of the user who performed the action
    /// </summary>
    public int ActorUserId { get; set; }

    /// <summary>
    /// Type of event that occurred
    /// </summary>
    public EventType EventType { get; set; }

    /// <summary>
    /// Status before the change (if applicable)
    /// </summary>
    public RequestStatus? FromStatus { get; set; }

    /// <summary>
    /// Status after the change (if applicable)
    /// </summary>
    public RequestStatus? ToStatus { get; set; }

    /// <summary>
    /// JSON snapshot of the complete request state at this point in time
    /// </summary>
    public string SnapshotJson { get; set; } = string.Empty;

    /// <summary>
    /// Reason for the action (e.g., approval/denial reason)
    /// </summary>
    public string? Reason { get; set; }

    /// <summary>
    /// Timestamp when this event occurred (UTC)
    /// </summary>
    public DateTime CreatedAt { get; set; }

    // Navigation properties

    /// <summary>
    /// The overtime request this history entry belongs to
    /// </summary>
    public OvertimeRequest Request { get; set; } = null!;

    /// <summary>
    /// The user who performed the action
    /// </summary>
    public Users.User Actor { get; set; } = null!;
}

/// <summary>
/// Types of events that can occur in the overtime request lifecycle
/// </summary>
public enum EventType
{
    /// <summary>
    /// Request was initially created
    /// </summary>
    Created,

    /// <summary>
    /// Request was submitted for PM review
    /// </summary>
    Submitted,

    /// <summary>
    /// PM approved the request
    /// </summary>
    PMApproved,

    /// <summary>
    /// PM denied the request
    /// </summary>
    PMDenied,

    /// <summary>
    /// PM updated the estimated or actual hours
    /// </summary>
    PMUpdatedHours,

    /// <summary>
    /// GM approved the request
    /// </summary>
    GMApproved,

    /// <summary>
    /// GM denied the request
    /// </summary>
    GMDenied,

    /// <summary>
    /// Request was cancelled by the requester
    /// </summary>
    Cancelled,

    /// <summary>
    /// Requester edited the request details
    /// </summary>
    EditedByRequester
}
