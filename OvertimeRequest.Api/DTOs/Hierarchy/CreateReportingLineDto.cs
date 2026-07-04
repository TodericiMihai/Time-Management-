using System.ComponentModel.DataAnnotations;

namespace OvertimeRequest.Api.DTOs.Hierarchy;

/// <summary>
/// DTO for creating a new reporting line
/// </summary>
public class CreateReportingLineDto
{
    /// <summary>
    /// The subordinate user ID (reports to the manager)
    /// </summary>
    [Required]
    public int ReporterId { get; set; }

    /// <summary>
    /// The manager user ID (supervisor)
    /// </summary>
    [Required]
    public int ManagerId { get; set; }

    /// <summary>
    /// Manager role: PM or GM
    /// </summary>
    [Required]
    [RegularExpression("^(PM|GM)$", ErrorMessage = "ManagerRole must be either 'PM' or 'GM'")]
    public string ManagerRole { get; set; } = string.Empty;

    /// <summary>
    /// The project ID this reporting relationship applies to
    /// </summary>
    [Required]
    [StringLength(50, MinimumLength = 1, ErrorMessage = "ProjectId must be between 1 and 50 characters")]
    public string ProjectId { get; set; } = string.Empty;
}
