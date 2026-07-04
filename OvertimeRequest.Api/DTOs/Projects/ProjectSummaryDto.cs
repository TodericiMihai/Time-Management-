namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// Simplified project DTO with essential project info including PM
/// </summary>
public class ProjectSummaryDto
{
    /// <summary>
    /// Project code (used as ProjectId in overtime requests)
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Project description/name
    /// </summary>
    public string ProjectDescription { get; set; } = string.Empty;

    /// <summary>
    /// Project manager's user ID (null if project has no PM assigned)
    /// </summary>
    public int? ProjectManagerId { get; set; }

    /// <summary>
    /// Project manager's display name (null if project has no PM assigned)
    /// </summary>
    public string? ProjectManagerName { get; set; }
}
