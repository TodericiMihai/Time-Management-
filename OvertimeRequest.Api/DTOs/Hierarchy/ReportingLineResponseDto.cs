using OvertimeRequest.Api.DTOs.Users;

namespace OvertimeRequest.Api.DTOs.Hierarchy;

/// <summary>
/// DTO for reporting line response
/// </summary>
public class ReportingLineResponseDto
{
    /// <summary>
    /// Reporting line ID
    /// </summary>
    public int Id { get; set; }

    /// <summary>
    /// The subordinate user (reports to manager)
    /// </summary>
    public UserResponseDto Reporter { get; set; } = null!;

    /// <summary>
    /// The manager user (supervisor)
    /// </summary>
    public UserResponseDto Manager { get; set; } = null!;

    /// <summary>
    /// Manager role: PM or GM
    /// </summary>
    public string ManagerRole { get; set; } = string.Empty;

    /// <summary>
    /// The project ID this reporting relationship applies to
    /// </summary>
    public string ProjectId { get; set; } = string.Empty;
}
