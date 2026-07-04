namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// DTO for project assignment response
/// </summary>
public class ProjectAssignmentDto
{
    /// <summary>
    /// Assignment ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Project code
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Project description/name
    /// </summary>
    public string ProjectDescription { get; set; } = string.Empty;

    /// <summary>
    /// Assigned user ID
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// Assigned user display name
    /// </summary>
    public string UserName { get; set; } = string.Empty;

    /// <summary>
    /// Assigned user email (UPN)
    /// </summary>
    public string UserEmail { get; set; } = string.Empty;

    /// <summary>
    /// User's role
    /// </summary>
    public string UserRole { get; set; } = string.Empty;

    /// <summary>
    /// User who created this assignment
    /// </summary>
    public int AssignedByUserId { get; set; }

    /// <summary>
    /// Name of user who created this assignment
    /// </summary>
    public string AssignedByName { get; set; } = string.Empty;

    /// <summary>
    /// When the assignment was created
    /// </summary>
    public DateTime AssignedAt { get; set; }

    /// <summary>
    /// Whether the assignment is active
    /// </summary>
    public bool IsActive { get; set; }
}
