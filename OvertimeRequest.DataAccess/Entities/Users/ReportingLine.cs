using OvertimeRequest.DataAccess.Entities.Projects;

namespace OvertimeRequest.DataAccess.Entities.Users;

/// <summary>
/// Represents the organizational hierarchy - who reports to whom for a specific project
/// Supports both User→PM and PM→GM relationships per project
/// </summary>
public class ReportingLine
{
    /// <summary>
    /// Primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// The subordinate user ID
    /// </summary>
    public int ReporterId { get; set; }

    /// <summary>
    /// The manager user ID
    /// </summary>
    public int ManagerId { get; set; }

    /// <summary>
    /// The role of the manager (PM or GM)
    /// </summary>
    public ManagerRole ManagerRole { get; set; }

    /// <summary>
    /// The project ID this reporting relationship applies to
    /// Enables project-specific hierarchies where the same user can have different managers per project
    /// </summary>
    public string ProjectId { get; set; } = null!;

    // Navigation properties

    /// <summary>
    /// The subordinate user
    /// </summary>
    public User Reporter { get; set; } = null!;

    /// <summary>
    /// The manager user
    /// </summary>
    public User Manager { get; set; } = null!;

    /// <summary>
    /// The project this reporting relationship applies to
    /// </summary>
    public Project? Project { get; set; }
}

/// <summary>
/// Manager roles in the reporting hierarchy
/// </summary>
public enum ManagerRole
{
    /// <summary>
    /// Project Manager - manages regular users
    /// </summary>
    PM,

    /// <summary>
    /// General Manager - manages project managers
    /// </summary>
    GM
}
