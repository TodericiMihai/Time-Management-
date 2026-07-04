using OvertimeRequest.DataAccess.Entities.Projects;

namespace OvertimeRequest.Api.Repositories;

/// <summary>
/// Repository interface for Project entity operations
/// Follows Repository pattern for data access abstraction
/// </summary>
public interface IProjectRepository
{
    /// <summary>
    /// Gets all projects, optionally including archived ones
    /// </summary>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of projects</returns>
    Task<List<Project>> GetAllAsync(bool includeArchived = false);

    /// <summary>
    /// Gets only active projects (not archived, within date range)
    /// </summary>
    /// <returns>List of active projects</returns>
    Task<List<Project>> GetActiveAsync();

    /// <summary>
    /// Gets a project by its unique project code
    /// </summary>
    /// <param name="projectCode">Project code to search for</param>
    /// <returns>Project or null if not found</returns>
    Task<Project?> GetByCodeAsync(string projectCode);

    /// <summary>
    /// Gets a project by its database ID
    /// </summary>
    /// <param name="id">Project ID</param>
    /// <returns>Project or null if not found</returns>
    Task<Project?> GetByIdAsync(int id);

    /// <summary>
    /// Searches projects by keyword (code or description)
    /// </summary>
    /// <param name="searchTerm">Search term</param>
    /// <param name="activeOnly">If true, searches only active projects</param>
    /// <returns>Matching projects</returns>
    Task<List<Project>> SearchAsync(string searchTerm, bool activeOnly = true);

    /// <summary>
    /// Gets all projects managed by a specific user
    /// </summary>
    /// <param name="managerId">User ID of the project manager</param>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of projects where the user is the manager</returns>
    Task<List<Project>> GetByManagerIdAsync(int managerId, bool includeArchived = false);

    /// <summary>
    /// Checks if a project with the given code exists
    /// </summary>
    /// <param name="projectCode">Project code to check</param>
    /// <returns>True if project exists</returns>
    Task<bool> ExistsAsync(string projectCode);

    /// <summary>
    /// Creates a new project
    /// </summary>
    /// <param name="project">Project entity to create</param>
    /// <returns>Created project with generated ID</returns>
    Task<Project> CreateAsync(Project project);

    /// <summary>
    /// Updates an existing project
    /// </summary>
    /// <param name="project">Project entity with updated values</param>
    /// <returns>Updated project</returns>
    Task<Project> UpdateAsync(Project project);

    /// <summary>
    /// Soft deletes a project by setting IsArchived = true
    /// </summary>
    /// <param name="projectCode">Project code to archive</param>
    Task DeleteAsync(string projectCode);

    /// <summary>
    /// Restores an archived project by setting IsArchived = false
    /// </summary>
    /// <param name="projectCode">Project code to restore</param>
    Task RestoreAsync(string projectCode);

    /// <summary>
    /// Gets all projects with full details including manager info
    /// Optimized for admin/GM views to avoid N+1 queries
    /// </summary>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of all projects with full details</returns>
    Task<List<Project>> GetAllWithDetailsAsync(bool includeArchived = false);
}
