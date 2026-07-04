using OvertimeRequest.Api.DTOs.Projects;

namespace OvertimeRequest.Api.Services.Interfaces;

/// <summary>
/// Service for managing project assignments (user-project relationships for time tracking)
/// </summary>
public interface IProjectAssignmentService
{
    /// <summary>
    /// Assigns a user to a project
    /// </summary>
    /// <param name="projectCode">The project code</param>
    /// <param name="userId">The user to assign</param>
    /// <param name="assignedByUserId">The user making the assignment</param>
    /// <returns>The created assignment</returns>
    Task<ProjectAssignmentDto> AssignUserToProjectAsync(string projectCode, int userId, int assignedByUserId);

    /// <summary>
    /// Removes a user from a project (soft delete)
    /// </summary>
    /// <param name="projectCode">The project code</param>
    /// <param name="userId">The user to remove</param>
    Task RemoveUserFromProjectAsync(string projectCode, int userId);

    /// <summary>
    /// Gets all team members assigned to a project
    /// </summary>
    /// <param name="projectCode">The project code</param>
    /// <returns>List of team members</returns>
    Task<List<ProjectTeamMemberDto>> GetProjectTeamAsync(string projectCode);

    /// <summary>
    /// Gets all project assignments for a user
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <returns>List of project assignments</returns>
    Task<List<ProjectAssignmentDto>> GetUserAssignmentsAsync(int userId);

    /// <summary>
    /// Checks if a user has access to a project (via assignment or as project manager)
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <param name="projectCode">The project code</param>
    /// <returns>True if user has access</returns>
    Task<bool> HasProjectAccessAsync(int userId, string projectCode);

    /// <summary>
    /// Checks if a user is assigned to a project (excluding project manager check)
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <param name="projectCode">The project code</param>
    /// <returns>True if user is assigned</returns>
    Task<bool> IsUserAssignedAsync(int userId, string projectCode);

    /// <summary>
    /// Gets all project codes a user has access to (via assignment or as project manager)
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <returns>List of project codes</returns>
    Task<List<string>> GetUserProjectCodesAsync(int userId);
}
