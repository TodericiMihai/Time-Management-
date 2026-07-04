namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// DTO for projects overview statistics (GM/Admin view)
/// </summary>
public class ProjectsOverviewDto
{
    /// <summary>
    /// Total number of projects
    /// </summary>
    public int TotalProjects { get; set; }

    /// <summary>
    /// Number of active (non-archived) projects
    /// </summary>
    public int ActiveProjects { get; set; }

    /// <summary>
    /// Number of archived projects
    /// </summary>
    public int ArchivedProjects { get; set; }

    /// <summary>
    /// Breakdown by project type
    /// </summary>
    public List<ProjectTypeCountDto> ProjectsByType { get; set; } = new();

    /// <summary>
    /// Breakdown by project status (active vs inactive based on dates)
    /// </summary>
    public ProjectStatusBreakdownDto StatusBreakdown { get; set; } = new();

    /// <summary>
    /// Total number of team members across all projects
    /// </summary>
    public int TotalTeamMembers { get; set; }

    /// <summary>
    /// Number of projects without a manager assigned
    /// </summary>
    public int ProjectsWithoutManager { get; set; }
}

/// <summary>
/// DTO for project count by type
/// </summary>
public class ProjectTypeCountDto
{
    /// <summary>
    /// Project type (P, PE, E, S, etc.)
    /// </summary>
    public string? ProjectType { get; set; }

    /// <summary>
    /// Display name for the type
    /// </summary>
    public string TypeDisplayName { get; set; } = string.Empty;

    /// <summary>
    /// Number of projects of this type
    /// </summary>
    public int Count { get; set; }
}

/// <summary>
/// DTO for project status breakdown
/// </summary>
public class ProjectStatusBreakdownDto
{
    /// <summary>
    /// Projects that are currently active (within date range and not archived)
    /// </summary>
    public int CurrentlyActive { get; set; }

    /// <summary>
    /// Projects that haven't started yet
    /// </summary>
    public int NotStarted { get; set; }

    /// <summary>
    /// Projects that have ended
    /// </summary>
    public int Completed { get; set; }

    /// <summary>
    /// Projects without defined dates
    /// </summary>
    public int NoDatesSet { get; set; }
}
