using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.DataAccess.Entities.Projects;

/// <summary>
/// Represents a project in the system
/// Projects can be of type "P" (Project) or "S" (Service)
/// </summary>
public class Project
{
    /// <summary>
    /// Primary key
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Unique project code/identifier (e.g., "578-2021", "000 Administrativ")
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Project display name/description
    /// </summary>
    public string ProjectDescription { get; set; } = string.Empty;

    /// <summary>
    /// Foreign key to the project manager (User)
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

    /// <summary>
    /// Indicates whether the project is archived (soft delete)
    /// </summary>
    public bool IsArchived { get; set; }

    /// <summary>
    /// When the project was created
    /// </summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>
    /// When the project was last updated
    /// </summary>
    public DateTime UpdatedAt { get; set; }

    /// <summary>
    /// Computed property: Project is active if not archived and within date range
    /// </summary>
    public bool IsActive => !IsArchived &&
        (!StartDate.HasValue || StartDate.Value <= DateTime.UtcNow) &&
        (!EndDate.HasValue || EndDate.Value >= DateTime.UtcNow);

    // Navigation properties

    /// <summary>
    /// The project manager (User)
    /// </summary>
    public User? ProjectManager { get; set; }

    /// <summary>
    /// Reporting lines associated with this project
    /// </summary>
    public ICollection<ReportingLine> ReportingLines { get; set; } = new List<ReportingLine>();

    /// <summary>
    /// User assignments to this project for time tracking
    /// </summary>
    public ICollection<ProjectAssignment> Assignments { get; set; } = new List<ProjectAssignment>();
}
