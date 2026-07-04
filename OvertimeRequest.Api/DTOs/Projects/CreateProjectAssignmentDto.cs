using System.ComponentModel.DataAnnotations;

namespace OvertimeRequest.Api.DTOs.Projects;

/// <summary>
/// DTO for creating a project assignment
/// </summary>
public class CreateProjectAssignmentDto
{
    /// <summary>
    /// User ID to assign to the project
    /// </summary>
    [Required]
    public int UserId { get; set; }
}
