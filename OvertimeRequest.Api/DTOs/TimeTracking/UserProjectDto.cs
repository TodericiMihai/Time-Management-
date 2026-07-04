namespace OvertimeRequest.Api.DTOs.TimeTracking;

/// <summary>
/// DTO representing a project that a user is assigned to via ReportingLines
/// Used for populating project dropdowns in task creation and filtering
/// </summary>
public class UserProjectDto
{
    /// <summary>
    /// Project code/identifier
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;

    /// <summary>
    /// Project code (same as ProjectId for consistency with frontend)
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Project description/name
    /// </summary>
    public string ProjectDescription { get; set; } = string.Empty;

    /// <summary>
    /// Project start date (optional)
    /// </summary>
    public DateTime? StartDate { get; set; }

    /// <summary>
    /// Project end date (optional)
    /// </summary>
    public DateTime? EndDate { get; set; }

    /// <summary>
    /// Whether the project is currently active
    /// Business rule: Active = Not archived AND within date range (if dates exist)
    /// </summary>
    public bool IsActive { get; set; }
}
