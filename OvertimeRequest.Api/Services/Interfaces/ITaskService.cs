using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.TimeTracking;
using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.Services.Interfaces;

/// <summary>
/// Service interface for task management operations
/// </summary>
public interface ITaskService
{
    // Task CRUD operations

    /// <summary>
    /// Create a new task
    /// </summary>
    /// <param name="userId">The user ID who will own the task (task assignee)</param>
    /// <param name="dto">Task creation data</param>
    /// <param name="assignedByUserId">Optional: The PM/GM/Admin user ID who is assigning the task to another user</param>
    System.Threading.Tasks.Task<TaskResponseDto> CreateTaskAsync(int userId, CreateTaskDto dto, int? assignedByUserId = null);

    /// <summary>
    /// Get a task by ID
    /// </summary>
    System.Threading.Tasks.Task<TaskResponseDto> GetTaskByIdAsync(int taskId, int userId);

    /// <summary>
    /// Get user's tasks with pagination and filters
    /// </summary>
    System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetUserTasksAsync(
        int userId, int pageNumber, int pageSize, bool? isArchived = null, string? projectId = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null);

    /// <summary>
    /// Update a task
    /// </summary>
    System.Threading.Tasks.Task<TaskResponseDto> UpdateTaskAsync(int taskId, int userId, UpdateTaskDto dto);

    /// <summary>
    /// Archive a task
    /// </summary>
    System.Threading.Tasks.Task ArchiveTaskAsync(int taskId, int userId);

    /// <summary>
    /// Unarchive a task
    /// </summary>
    System.Threading.Tasks.Task UnarchiveTaskAsync(int taskId, int userId);

    /// <summary>
    /// Delete a task
    /// </summary>
    System.Threading.Tasks.Task DeleteTaskAsync(int taskId, int userId);

    // Project access

    /// <summary>
    /// Get all project IDs that a user is authorized to create tasks for
    /// </summary>
    System.Threading.Tasks.Task<List<string>> GetAuthorizedProjectsAsync(int userId);

    // Statistics

    /// <summary>
    /// Get user's time tracking statistics
    /// </summary>
    System.Threading.Tasks.Task<TimeTrackingStatsDto> GetUserStatisticsAsync(int userId);

    // PM/GM views

    /// <summary>
    /// Get team tasks for a manager (PM/GM)
    /// </summary>
    /// <param name="managerId">The manager's user ID</param>
    /// <param name="pageNumber">Page number for pagination</param>
    /// <param name="pageSize">Page size for pagination</param>
    /// <param name="isArchived">Filter by archived status</param>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific team member</param>
    /// <param name="status">Optional: Filter by task status</param>
    /// <param name="priority">Optional: Filter by task priority</param>
    System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetTeamTasksAsync(
        int managerId, int pageNumber, int pageSize, bool? isArchived = null,
        string? projectId = null, int? userId = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null,
        string? searchQuery = null);

    /// <summary>
    /// Get team statistics for a manager (PM/GM)
    /// </summary>
    /// <param name="managerId">The manager's user ID</param>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific team member</param>
    System.Threading.Tasks.Task<TimeTrackingStatsDto> GetTeamStatisticsAsync(int managerId, string? projectId = null, int? userId = null);

    // GM/Admin views

    /// <summary>
    /// Get all team tasks across all projects (for GM/Admin only)
    /// Unlike GetTeamTasksAsync which filters by managed projects, this returns ALL tasks
    /// </summary>
    /// <param name="pageNumber">Page number for pagination</param>
    /// <param name="pageSize">Page size for pagination</param>
    /// <param name="isArchived">Filter by archived status</param>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific user</param>
    /// <param name="status">Optional: Filter by task status</param>
    /// <param name="priority">Optional: Filter by task priority</param>
    System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetAllTeamTasksAsync(
        int pageNumber, int pageSize, bool? isArchived = null,
        string? projectId = null, int? userId = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null,
        string? searchQuery = null);

    /// <summary>
    /// Get statistics across all projects (for GM/Admin only)
    /// </summary>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific user</param>
    System.Threading.Tasks.Task<TimeTrackingStatsDto> GetAllTeamStatisticsAsync(string? projectId = null, int? userId = null);

    // Project views

    /// <summary>
    /// Get all tasks for a specific project (for PM/GM/Admin)
    /// </summary>
    /// <param name="projectId">The project code/ID</param>
    /// <param name="requestingUserId">The user ID requesting the data (must have access to project)</param>
    /// <param name="pageNumber">Page number for pagination</param>
    /// <param name="pageSize">Page size for pagination</param>
    /// <param name="isArchived">Optional filter by archived status</param>
    /// <param name="status">Optional: Filter by task status</param>
    /// <param name="priority">Optional: Filter by task priority</param>
    System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetProjectTasksAsync(
        string projectId, int requestingUserId, int pageNumber, int pageSize, bool? isArchived = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null);

    // Status statistics

    /// <summary>
    /// Get user's task status and priority statistics
    /// </summary>
    System.Threading.Tasks.Task<TaskStatusStatisticsDto> GetUserStatusStatisticsAsync(int userId);

    /// <summary>
    /// Get team's task status and priority statistics for a manager (PM/GM)
    /// </summary>
    System.Threading.Tasks.Task<TaskStatusStatisticsDto> GetTeamStatusStatisticsAsync(int managerId);

    /// <summary>
    /// Get organization-wide task status and priority statistics (for GM/Admin)
    /// </summary>
    System.Threading.Tasks.Task<TaskStatusStatisticsDto> GetAllTeamStatusStatisticsAsync();
}
