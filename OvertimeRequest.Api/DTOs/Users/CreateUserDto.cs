namespace OvertimeRequest.Api.DTOs.Users;

/// <summary>
/// DTO for creating a new user
/// </summary>
public class CreateUserDto
{
    /// <summary>
    /// Azure AD unique object identifier
    /// Optional - will be auto-populated on first user login
    /// </summary>
    public string? EntraObjectId { get; set; }

    /// <summary>
    /// User Principal Name (email)
    /// </summary>
    public string UPN { get; set; } = string.Empty;

    /// <summary>
    /// Display name from Azure AD
    /// </summary>
    public string DisplayName { get; set; } = string.Empty;

    /// <summary>
    /// User role: User, PM, GM, Admin
    /// </summary>
    public string Role { get; set; } = string.Empty;

    /// <summary>
    /// Whether the user can access company-wide statistics and reports
    /// </summary>
    public bool CanAccessStatistics { get; set; }

    /// <summary>
    /// Whether this PM can give final overtime approval without GM escalation
    /// </summary>
    public bool CanFinalApproveOvertime { get; set; }
}
