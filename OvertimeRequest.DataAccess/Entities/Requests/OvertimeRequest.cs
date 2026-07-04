namespace OvertimeRequest.DataAccess.Entities.Requests;

/// <summary>
/// Represents an overtime request with approval workflow
/// </summary>
public class OvertimeRequest
{
    /// <summary>
    /// Primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// ID of the user who created the request
    /// </summary>
    public int RequesterId { get; set; }

    /// <summary>
    /// Project ID from external Projects service
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project name - denormalized for reporting efficiency
    /// </summary>
    public string ProjectName { get; set; } = string.Empty;

    /// <summary>
    /// Reason provided by the user for requesting overtime
    /// </summary>
    public string UserReason { get; set; } = string.Empty;

    /// <summary>
    /// Estimated hours for the overtime work
    /// </summary>
    public decimal EstimatedHours { get; set; }

    /// <summary>
    /// Actual hours worked (set by PM/GM during approval)
    /// </summary>
    public decimal? ActualHours { get; set; }

    /// <summary>
    /// ID of the assigned Project Manager (resolved at submission)
    /// </summary>
    public int? PMId { get; set; }

    /// <summary>
    /// ID of the assigned General Manager (resolved when escalating to GM)
    /// </summary>
    public int? GMId { get; set; }

    /// <summary>
    /// Timestamp when the request was created (UTC)
    /// </summary>
    public DateTime RequestedAt { get; set; }

    /// <summary>
    /// Timestamp when PM made their decision (UTC)
    /// </summary>
    public DateTime? PMDecisionAt { get; set; }

    /// <summary>
    /// Timestamp when GM made their decision (UTC)
    /// </summary>
    public DateTime? GMDecisionAt { get; set; }

    /// <summary>
    /// PM's reason for approval/denial (required when PM acts)
    /// </summary>
    public string? PMReason { get; set; }

    /// <summary>
    /// GM's reason for approval/denial (required when GM acts)
    /// </summary>
    public string? GMReason { get; set; }

    /// <summary>
    /// Current status of the overtime request
    /// </summary>
    public RequestStatus Status { get; set; }

    /// <summary>
    /// Version number for optimistic concurrency control
    /// </summary>
    public int Version { get; set; } = 1;

    /// <summary>
    /// Timestamp of the last update (UTC)
    /// </summary>
    public DateTime LastUpdatedAt { get; set; }

    // Navigation properties

    /// <summary>
    /// The user who created the request
    /// </summary>
    public Users.User Requester { get; set; } = null!;

    /// <summary>
    /// The assigned Project Manager
    /// </summary>
    public Users.User? PM { get; set; }

    /// <summary>
    /// The assigned General Manager
    /// </summary>
    public Users.User? GM { get; set; }

    /// <summary>
    /// Complete audit history for this request
    /// </summary>
    public ICollection<OvertimeRequestHistory> History { get; set; } = new List<OvertimeRequestHistory>();
}

/// <summary>
/// Status workflow for overtime requests
/// </summary>
public enum RequestStatus
{
    /// <summary>
    /// Request is being drafted by the user
    /// </summary>
    Draft,

    /// <summary>
    /// Request submitted and awaiting PM review
    /// </summary>
    PendingPM,

    /// <summary>
    /// PM approved, now awaiting GM review
    /// </summary>
    ApprovedPM,

    /// <summary>
    /// PM denied the request - terminal state
    /// </summary>
    DeniedPM,

    /// <summary>
    /// Request escalated to GM and awaiting GM review
    /// </summary>
    PendingGM,

    /// <summary>
    /// GM approved - terminal state, overtime authorized
    /// </summary>
    ApprovedGM,

    /// <summary>
    /// GM denied the request - terminal state
    /// </summary>
    DeniedGM,

    /// <summary>
    /// Request cancelled by user - terminal state
    /// </summary>
    Cancelled
}
