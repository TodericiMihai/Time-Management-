using OvertimeRequest.Api.DTOs.Hierarchy;

namespace OvertimeRequest.Api.Services.Interfaces;

/// <summary>
/// Service interface for reporting line operations
/// Supports project-based hierarchies where users can have different managers per project
/// </summary>
public interface IReportingLineService
{
    /// <summary>
    /// Creates a new reporting line for a specific project
    /// </summary>
    /// <param name="dto">The reporting line details including ProjectId</param>
    /// <returns>The created reporting line</returns>
    /// <exception cref="InvalidOperationException">Thrown when reporter or manager doesn't exist, or a duplicate reporting line exists</exception>
    Task<ReportingLineResponseDto> CreateAsync(CreateReportingLineDto dto);

    /// <summary>
    /// Creates multiple reporting lines in a single transaction
    /// Used for bulk user assignments to the same manager on a project
    /// </summary>
    /// <param name="dto">Bulk creation DTO with multiple reporter IDs</param>
    /// <returns>List of created reporting line DTOs</returns>
    /// <exception cref="KeyNotFoundException">If reporter, manager, or project not found</exception>
    /// <exception cref="InvalidOperationException">If duplicate reporting lines detected</exception>
    Task<List<ReportingLineResponseDto>> BulkCreateAsync(BulkCreateReportingLineDto dto);

    /// <summary>
    /// Gets a reporting line by ID
    /// </summary>
    /// <param name="id">The reporting line ID</param>
    /// <returns>The reporting line or null if not found</returns>
    Task<ReportingLineResponseDto?> GetByIdAsync(int id);

    /// <summary>
    /// Gets all reporting lines, optionally filtered by project
    /// </summary>
    /// <param name="projectId">Optional project ID to filter by</param>
    /// <returns>List of reporting lines</returns>
    Task<List<ReportingLineResponseDto>> GetAllAsync(string? projectId = null);

    /// <summary>
    /// Gets all direct reports for a manager, optionally filtered by project
    /// </summary>
    /// <param name="managerId">The manager's user ID</param>
    /// <param name="projectId">Optional project ID to filter by</param>
    /// <returns>List of reporting lines where the specified user is the manager</returns>
    Task<List<ReportingLineResponseDto>> GetByManagerIdAsync(int managerId, string? projectId = null);

    /// <summary>
    /// Gets the reporting line for a specific reporter on a specific project
    /// </summary>
    /// <param name="reporterId">The reporter's user ID</param>
    /// <param name="projectId">The project ID</param>
    /// <returns>The reporting line or null if not found</returns>
    Task<ReportingLineResponseDto?> GetByReporterIdAsync(int reporterId, string projectId);

    /// <summary>
    /// Updates an existing reporting line
    /// </summary>
    /// <param name="id">The reporting line ID</param>
    /// <param name="dto">The updated details</param>
    /// <returns>The updated reporting line</returns>
    /// <exception cref="KeyNotFoundException">Thrown when reporting line doesn't exist</exception>
    Task<ReportingLineResponseDto> UpdateAsync(int id, UpdateReportingLineDto dto);

    /// <summary>
    /// Deletes a reporting line
    /// </summary>
    /// <param name="id">The reporting line ID to delete</param>
    /// <returns>True if deleted successfully, false if not found</returns>
    Task<bool> DeleteAsync(int id);

    /// <summary>
    /// Gets all unique project IDs that a user is assigned to via reporting lines
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <returns>List of unique project IDs the user is assigned to</returns>
    Task<List<string>> GetUserProjectsAsync(int userId);

    /// <summary>
    /// Checks if a user has access to a specific project via any reporting line
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <param name="projectId">The project ID to check</param>
    /// <returns>True if user has access to the project, false otherwise</returns>
    Task<bool> HasAccessToProjectAsync(int userId, string projectId);

    /// <summary>
    /// Gets all projects that a user is assigned to via reporting lines with full project details
    /// Includes project metadata like start date, end date, and active status
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <returns>List of user projects with full details</returns>
    Task<List<DTOs.TimeTracking.UserProjectDto>> GetUserProjectsWithDetailsAsync(int userId);
}
