namespace OvertimeRequest.Api.DTOs.Users;

/// <summary>
/// DTO for user response
/// </summary>
public class UserResponseDto
{
    /// <summary>
    /// User ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// Azure AD unique object identifier
    /// May be null if not yet populated by first login
    /// </summary>
    public string? EntraObjectId { get; set; }

    /// <summary>
    /// User Principal Name (email)
    /// </summary>
    public string UPN { get; set; } = string.Empty;

    /// <summary>
    /// Display name
    /// </summary>
    public string DisplayName { get; set; } = string.Empty;

    /// <summary>
    /// User role: User, PM, GM, Admin
    /// </summary>
    public string Role { get; set; } = string.Empty;

    /// <summary>
    /// Is user account active
    /// </summary>
    public bool IsActive { get; set; }

    /// <summary>
    /// Whether the user can access company-wide statistics and reports
    /// </summary>
    public bool CanAccessStatistics { get; set; }

    /// <summary>
    /// Whether this PM can give final overtime approval without GM escalation
    /// </summary>
    public bool CanFinalApproveOvertime { get; set; }
}
