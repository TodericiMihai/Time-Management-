namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// DTO for creating a new project
/// </summary>
public class CreateProjectDto
{
    /// <summary>
    /// Unique project code/identifier (e.g., "578-2021")
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Project display name/description
    /// </summary>
    public string ProjectDescription { get; set; } = string.Empty;

    /// <summary>
    /// ID of the project manager (User)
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
