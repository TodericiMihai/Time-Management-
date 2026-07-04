namespace OvertimeRequest.DataAccess.Entities.Users;

/// <summary>
/// Represents a user in the system, mapped to Azure AD (Entra ID) via SSO
/// </summary>
public class User
{
    /// <summary>
    /// Surrogate primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Azure AD Object ID - unique identifier from Entra ID
    /// Optional during user creation, auto-populated on first login
    /// </summary>
    public string? EntraObjectId { get; set; }

    /// <summary>
    /// User Principal Name (e.g., user@domain.com)
    /// </summary>
    public string UPN { get; set; } = string.Empty;

    /// <summary>
    /// Display name from Azure AD
    /// </summary>
    public string DisplayName { get; set; } = string.Empty;

    /// <summary>
    /// User role in the system: User, PM (Project Manager), GM (General Manager), or Admin
    /// </summary>
    public UserRole Role { get; set; }

    /// <summary>
    /// The last role synced from Entra ID. Used to detect Entra role changes
    /// so we can distinguish "Entra changed the role" from "admin manually elevated in DB".
    /// </summary>
    public UserRole? LastSyncedEntraRole { get; set; }

    /// <summary>
    /// Indicates whether the user account is active
    /// </summary>
    public bool IsActive { get; set; } = true;

    /// <summary>
    /// Indicates whether the user can access company-wide statistics and reports
    /// </summary>
    public bool CanAccessStatistics { get; set; } = false;

    /// <summary>
    /// When true, this PM can give final overtime approval without GM escalation.
    /// Only meaningful for users with PM role.
    /// </summary>
    public bool CanFinalApproveOvertime { get; set; } = false;

    // Navigation properties

    /// <summary>
    /// Overtime requests created by this user
    /// </summary>
    public ICollection<Requests.OvertimeRequest> OvertimeRequests { get; set; } = new List<Requests.OvertimeRequest>();

    /// <summary>
    /// Overtime requests where this user is the assigned PM
    /// </summary>
    public ICollection<Requests.OvertimeRequest> OvertimeRequestsAsPM { get; set; } = new List<Requests.OvertimeRequest>();

    /// <summary>
    /// Overtime requests where this user is the assigned GM
    /// </summary>
    public ICollection<Requests.OvertimeRequest> OvertimeRequestsAsGM { get; set; } = new List<Requests.OvertimeRequest>();

    /// <summary>
    /// Reporting lines where this user is the subordinate
    /// </summary>
    public ICollection<ReportingLine> ReportingLinesAsReporter { get; set; } = new List<ReportingLine>();

    /// <summary>
    /// Reporting lines where this user is the manager
    /// </summary>
    public ICollection<ReportingLine> ReportingLinesAsManager { get; set; } = new List<ReportingLine>();

    /// <summary>
    /// Audit history entries created by this user
    /// </summary>
    public ICollection<Requests.OvertimeRequestHistory> HistoryEntries { get; set; } = new List<Requests.OvertimeRequestHistory>();

    /// <summary>
    /// Project assignments where this user is assigned to projects for time tracking
    /// </summary>
    public ICollection<Projects.ProjectAssignment> ProjectAssignments { get; set; } = new List<Projects.ProjectAssignment>();
}

/// <summary>
/// User roles in the overtime request system
/// </summary>
public enum UserRole
{
    /// <summary>
    /// Regular user who can submit overtime requests
    /// </summary>
    User,

    /// <summary>
    /// Project Manager - first level approver
    /// </summary>
    PM,

    /// <summary>
    /// General Manager - second level approver
    /// </summary>
    GM,

    /// <summary>
    /// Administrator with system-wide privileges
    /// </summary>
    Admin
}
