namespace OvertimeRequest.Api.DTOs.External;

/// <summary>
/// DTO representing a project from the local database
/// </summary>
public class ProjectDto
{
    /// <summary>
    /// Internal database ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Project code/identifier (maps to ProjectId in OvertimeRequest system)
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Project description/name (maps to ProjectName in OvertimeRequest system)
    /// </summary>
    public string ProjectDescription { get; set; } = string.Empty;

    /// <summary>
    /// ID of the project manager (FK to Users table)
    /// </summary>
    public int? ProjectManagerId { get; set; }

    /// <summary>
    /// Name of the project manager
    /// </summary>
    public string? ProjectManagerName { get; set; }

    /// <summary>
    /// Project start date
    /// </summary>
    public DateTime? StartDate { get; set; }

    /// <summary>
    /// Project end date
    /// </summary>
    public DateTime? EndDate { get; set; }

    /// <summary>
    /// When the project was created
    /// </summary>
    public DateTime? CreatedAt { get; set; }

    /// <summary>
    /// When the project was last updated
    /// </summary>
    public DateTime? UpdatedAt { get; set; }

    /// <summary>
    /// Project type: "P" = Project, "S" = Service
    /// </summary>
    public string? ProjectType { get; set; }

    /// <summary>
    /// Location name (e.g., "Timișoara", "București")
    /// </summary>
    public string? Location { get; set; }

    /// <summary>
    /// Whether the project is archived (inactive)
    /// </summary>
    public bool IsArchived { get; set; }

    /// <summary>
    /// Checks if the project is currently active
    /// Business rule: Active = Not archived AND within date range (if dates exist)
    /// </summary>
    public bool IsActive
    {
        get
        {
            if (IsArchived) return false;

            var now = DateTime.UtcNow.Date;

            // If no dates specified, consider active
            if (!StartDate.HasValue && !EndDate.HasValue) return true;

            // Check if current date is within project timeline
            var afterStart = !StartDate.HasValue || now >= StartDate.Value.Date;
            var beforeEnd = !EndDate.HasValue || now <= EndDate.Value.Date;

            return afterStart && beforeEnd;
        }
    }
}
