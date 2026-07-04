using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.DataAccess.Entities.Projects;

/// <summary>
/// Represents a user's assignment to a project for time tracking purposes.
/// This is separate from ReportingLine which handles overtime approval hierarchy.
/// </summary>
public class ProjectAssignment
{
    /// <summary>
    /// Primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// The project code this assignment is for
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// The user assigned to the project
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// The user who created this assignment (PM or Admin)
    /// </summary>
    public int AssignedByUserId { get; set; }

    /// <summary>
    /// When the assignment was created
    /// </summary>
    public DateTime AssignedAt { get; set; }

    /// <summary>
    /// When the assignment was removed (soft delete)
    /// Null means the assignment is active
    /// </summary>
    public DateTime? RemovedAt { get; set; }

    /// <summary>
    /// Whether this assignment is currently active
    /// </summary>
    public bool IsActive => RemovedAt == null;

    // Navigation properties

    /// <summary>
    /// The project this assignment belongs to
    /// </summary>
    public Project Project { get; set; } = null!;

    /// <summary>
    /// The user assigned to the project
    /// </summary>
    public User User { get; set; } = null!;

    /// <summary>
    /// The user who created this assignment
    /// </summary>
    public User AssignedBy { get; set; } = null!;
}
