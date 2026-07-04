using System.ComponentModel.DataAnnotations;

namespace OvertimeRequest.Api.DTOs.Hierarchy;

/// <summary>
/// DTO for creating multiple reporting lines at once (bulk operation)
/// Use case: Admin assigns multiple users to the same PM on a project
/// </summary>
public class BulkCreateReportingLineDto
{
    /// <summary>
    /// List of subordinate user IDs to create reporting lines for
    /// </summary>
    [Required]
    [MinLength(1, ErrorMessage = "At least one reporter is required")]
    public List<int> ReporterIds { get; set; } = new();

    /// <summary>
    /// The manager user ID (supervisor) - PM if hierarchical, GM if direct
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
    /// The General Manager ID (required for all reporting lines)
    /// When ManagerRole is PM, this creates the PM -> GM link
    /// </summary>
    [Required]
    public int GMId { get; set; }

    /// <summary>
    /// The project ID this reporting relationship applies to
    /// </summary>
    [Required]
    [StringLength(50, MinimumLength = 1, ErrorMessage = "ProjectId must be between 1 and 50 characters")]
    public string ProjectId { get; set; } = string.Empty;
}
