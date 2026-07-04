using OvertimeRequest.Api.DTOs.External;
using OvertimeRequest.Api.DTOs.Projects;

namespace OvertimeRequest.Api.Services.Projects;

/// <summary>
/// High-level service for project operations
/// Responsibility: Business logic orchestration (SRP)
/// Uses local database via IProjectRepository
/// </summary>
public interface IProjectsService
{
    // ============================================
    // Read Operations
    // ============================================

    /// <summary>
    /// Gets all projects from the local database
    /// </summary>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of all projects</returns>
    Task<List<ProjectDto>> GetAllProjectsAsync(bool includeArchived = false);

    /// <summary>
    /// Gets only active projects (not archived, within date range)
    /// </summary>
    /// <returns>List of active projects</returns>
    Task<List<ProjectDto>> GetActiveProjectsAsync();

    /// <summary>
    /// Gets a project by its project code
    /// </summary>
    /// <param name="projectCode">Project code to search for</param>
    /// <returns>Project details or null if not found</returns>
    Task<ProjectDto?> GetProjectByCodeAsync(string projectCode);

    /// <summary>
    /// Validates if a project code exists and is active
    /// </summary>
    /// <param name="projectCode">Project code to validate</param>
    /// <returns>True if project exists and is active, false otherwise</returns>
    Task<bool> ValidateProjectExistsAsync(string projectCode);

    /// <summary>
    /// Searches projects by keyword (code, description, or manager name)
    /// </summary>
    /// <param name="searchTerm">Search term</param>
    /// <param name="activeOnly">If true, returns only active projects</param>
    /// <returns>Matching projects</returns>
    Task<List<ProjectDto>> SearchProjectsAsync(string searchTerm, bool activeOnly = true);

    /// <summary>
    /// Gets simplified project summaries for frontend autocomplete
    /// </summary>
    /// <param name="activeOnly">If true, returns only active projects</param>
    /// <returns>Simplified project DTOs</returns>
    Task<List<ProjectSummaryDto>> GetProjectSummariesAsync(bool activeOnly = true);

    /// <summary>
    /// Gets projects assigned to a specific user through reporting lines
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <returns>List of projects where the user has a reporting line entry</returns>
    Task<List<ProjectSummaryDto>> GetUserAssignedProjectsAsync(int userId);

    /// <summary>
    /// Gets all projects managed by a specific user (where they are ProjectManager)
    /// </summary>
    /// <param name="managerId">User ID of the project manager</param>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of projects where the user is the manager</returns>
    Task<List<ProjectDto>> GetProjectsByManagerAsync(int managerId, bool includeArchived = false);

    /// <summary>
    /// Gets all projects with full details (optimized for GM/Admin views)
    /// Single query instead of N+1 calls
    /// </summary>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of all projects with full details</returns>
    Task<List<ProjectDto>> GetAllProjectsWithDetailsAsync(bool includeArchived = false);

    /// <summary>
    /// Gets projects overview statistics (for GM/Admin dashboard)
    /// </summary>
    /// <returns>Projects overview with counts by type and status</returns>
    Task<ProjectsOverviewDto> GetProjectsOverviewAsync();

    // ============================================
    // CRUD Operations
    // ============================================

    /// <summary>
    /// Creates a new project
    /// </summary>
    /// <param name="dto">Project creation data</param>
    /// <returns>Created project</returns>
    Task<ProjectDto> CreateProjectAsync(CreateProjectDto dto);

    /// <summary>
    /// Updates an existing project
    /// </summary>
    /// <param name="projectCode">Project code to update</param>
    /// <param name="dto">Updated project data</param>
    /// <returns>Updated project</returns>
    Task<ProjectDto> UpdateProjectAsync(string projectCode, UpdateProjectDto dto);

    /// <summary>
    /// Soft deletes a project (sets IsArchived = true)
    /// </summary>
    /// <param name="projectCode">Project code to archive</param>
    Task DeleteProjectAsync(string projectCode);

    /// <summary>
    /// Restores an archived project (sets IsArchived = false)
    /// </summary>
    /// <param name="projectCode">Project code to restore</param>
    Task RestoreProjectAsync(string projectCode);
}
