namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// DTO for project validation response
/// </summary>
public class ProjectValidationDto
{
    /// <summary>
    /// The project code that was validated
    /// </summary>
    public string ProjectCode { get; set; } = string.Empty;

    /// <summary>
    /// Whether the project code is valid and active
    /// </summary>
    public bool IsValid { get; set; }

    /// <summary>
    /// Validation message
    /// </summary>
    public string Message { get; set; } = string.Empty;
}
