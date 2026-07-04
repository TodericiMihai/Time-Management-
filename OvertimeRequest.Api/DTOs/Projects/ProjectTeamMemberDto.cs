namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// DTO for project team member (simplified view)
/// </summary>
public class ProjectTeamMemberDto
{
    /// <summary>
    /// User ID
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// User display name
    /// </summary>
    public string DisplayName { get; set; } = string.Empty;

    /// <summary>
    /// User email (UPN)
    /// </summary>
    public string Email { get; set; } = string.Empty;

    /// <summary>
    /// User's role in the system
    /// </summary>
    public string Role { get; set; } = string.Empty;

    /// <summary>
    /// When the user was assigned to the project
    /// </summary>
    public DateTime AssignedAt { get; set; }

    /// <summary>
    /// Name of user who assigned them
    /// </summary>
    public string AssignedBy { get; set; } = string.Empty;
}
