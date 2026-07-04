namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// DTO for updating an existing project
/// All fields are optional - only provided fields will be updated
/// </summary>
public class UpdateProjectDto
{
    /// <summary>
    /// Project display name/description
    /// </summary>
    public string? ProjectDescription { get; set; }

    /// <summary>
    /// ID of the project manager (User)
    /// Set to null to remove the project manager
    /// </summary>
    public int? ProjectManagerId { get; set; }

    /// <summary>
    /// Project start date
    /// </summary>
    public DateTime? StartDate { get; set; }

    /// <summary>
    /// Project end date
    /// </summary>
    public DateTime? EndDate { get; set; }

    /// <summary>
    /// Project type: "P" = Project, "S" = Service
    /// </summary>
    public string? ProjectType { get; set; }

    /// <summary>
    /// Location name (e.g., "Timișoara", "București")
    /// </summary>
    public string? Location { get; set; }
}
