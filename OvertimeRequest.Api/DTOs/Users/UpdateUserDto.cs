namespace OvertimeRequest.Api.DTOs.Users;

/// <summary>
/// DTO for updating an existing user
/// </summary>
public class UpdateUserDto
{
    /// <summary>
    /// Display name
    /// </summary>
    public string? DisplayName { get; set; }

    /// <summary>
    /// User role: User, PM, GM, Admin
    /// </summary>
    public string? Role { get; set; }

    /// <summary>
    /// Is user account active
    /// </summary>
    public bool? IsActive { get; set; }

    /// <summary>
    /// Whether the user can access company-wide statistics and reports
    /// </summary>
    public bool? CanAccessStatistics { get; set; }

    /// <summary>
    /// Whether this PM can give final overtime approval without GM escalation
    /// </summary>
    public bool? CanFinalApproveOvertime { get; set; }
}
