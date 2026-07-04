using System.ComponentModel.DataAnnotations;

namespace OvertimeRequest.Api.DTOs.Hierarchy;

/// <summary>
/// DTO for updating an existing reporting line
/// </summary>
public class UpdateReportingLineDto
{
    /// <summary>
    /// The new manager user ID (optional)
    /// </summary>
    public int? ManagerId { get; set; }

    /// <summary>
    /// Manager role: PM or GM (optional)
    /// </summary>
    [RegularExpression("^(PM|GM)$", ErrorMessage = "ManagerRole must be either 'PM' or 'GM'")]
    public string? ManagerRole { get; set; }

    /// <summary>
    /// The project ID this reporting relationship applies to (optional)
    /// If provided, must be between 1 and 50 characters
    /// </summary>
    [StringLength(50, MinimumLength = 1, ErrorMessage = "ProjectId must be between 1 and 50 characters")]
    public string? ProjectId { get; set; }
}
