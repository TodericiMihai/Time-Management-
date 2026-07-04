using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.Api.Services.Interfaces;
using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for task management operations
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize] // Require authentication for all endpoints
public class TasksController : ControllerBase
{
    private readonly ITaskService _taskService;
    private readonly ILogger<TasksController> _logger;

    public TasksController(ITaskService taskService, ILogger<TasksController> logger)
    {
        _taskService = taskService;
        _logger = logger;
    }

    /// <summary>
    /// Create a new task
    /// </summary>
    /// <param name="dto">Task creation data</param>
    /// <param name="userId">The user ID who will own the task (task assignee)</param>
    /// <param name="assignedByUserId">Optional: The PM/GM/Admin user ID who is assigning the task to another user</param>
    [HttpPost]
    [ProducesResponseType(typeof(TaskResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<TaskResponseDto>> CreateTask(
        [FromBody] CreateTaskDto dto,
        [FromHeader(Name = "X-User-Id")] int userId,
        [FromHeader(Name = "X-Assigned-By-Id")] int? assignedByUserId = null)
    {
        try
        {
            var result = await _taskService.CreateTaskAsync(userId, dto, assignedByUserId);
            return CreatedAtAction(nameof(GetTaskById), new { id = result.Id }, result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Get task by ID
    /// </summary>
    [HttpGet("{id}")]
    [ProducesResponseType(typeof(TaskResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TaskResponseDto>> GetTaskById(
        int id,
        [FromHeader(Name = "X-User-Id")] int userId)
    {
        try
        {
            var result = await _taskService.GetTaskByIdAsync(id, userId);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Get user's tasks with pagination
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <param name="pageNumber">Page number for pagination</param>
    /// <param name="pageSize">Page size for pagination</param>
    /// <param name="isArchived">Filter by archived status</param>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="status">Optional: Filter by task status (ToDo=0, InProgress=1, Completed=2)</param>
    /// <param name="priority">Optional: Filter by task priority (Low=0, Medium=1, High=2, Critical=3)</param>
    [HttpGet("user/{userId}")]
    [ProducesResponseType(typeof(PagedResult<TaskSummaryDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<TaskSummaryDto>>> GetUserTasks(
        int userId,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] bool? isArchived = null,
        [FromQuery] string? projectId = null,
        [FromQuery] TaskStatusEnum? status = null,
        [FromQuery] TaskPriorityEnum? priority = null)
    {
        var result = await _taskService.GetUserTasksAsync(userId, pageNumber, pageSize, isArchived, projectId, status, priority);
        return Ok(result);
    }

    /// <summary>
    /// Update a task
    /// </summary>
    [HttpPut("{id}")]
    [ProducesResponseType(typeof(TaskResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TaskResponseDto>> UpdateTask(
        int id,
        [FromBody] UpdateTaskDto dto,
        [FromHeader(Name = "X-User-Id")] int userId)
    {
        try
        {
            var result = await _taskService.UpdateTaskAsync(id, userId, dto);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Archive a task
    /// </summary>
    [HttpPost("{id}/archive")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ArchiveTask(
        int id,
        [FromHeader(Name = "X-User-Id")] int userId)
    {
        try
        {
            await _taskService.ArchiveTaskAsync(id, userId);
            return NoContent();
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Unarchive a task
    /// </summary>
    [HttpPost("{id}/unarchive")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UnarchiveTask(
        int id,
        [FromHeader(Name = "X-User-Id")] int userId)
    {
        try
        {
            await _taskService.UnarchiveTaskAsync(id, userId);
            return NoContent();
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Delete a task
    /// </summary>
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteTask(
        int id,
        [FromHeader(Name = "X-User-Id")] int userId)
    {
        try
        {
            await _taskService.DeleteTaskAsync(id, userId);
            return NoContent();
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Get projects the user is authorized to create tasks for
    /// </summary>
    [HttpGet("user/{userId}/authorized-projects")]
    [ProducesResponseType(typeof(List<string>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<string>>> GetAuthorizedProjects(int userId)
    {
        var result = await _taskService.GetAuthorizedProjectsAsync(userId);
        return Ok(result);
    }

    /// <summary>
    /// Get user's time tracking statistics
    /// </summary>
    [HttpGet("user/{userId}/statistics")]
    [ProducesResponseType(typeof(TimeTrackingStatsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<TimeTrackingStatsDto>> GetUserStatistics(int userId)
    {
        var result = await _taskService.GetUserStatisticsAsync(userId);
        return Ok(result);
    }

    /// <summary>
    /// Get user's task status and priority statistics
    /// </summary>
    /// <param name="userId">The user ID</param>
    [HttpGet("user/{userId}/status-statistics")]
    [ProducesResponseType(typeof(TaskStatusStatisticsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<TaskStatusStatisticsDto>> GetUserStatusStatistics(int userId)
    {
        var result = await _taskService.GetUserStatusStatisticsAsync(userId);
        return Ok(result);
    }

    /// <summary>
    /// Get team tasks (for PM/GM)
    /// </summary>
    /// <param name="managerId">The manager's user ID</param>
    /// <param name="pageNumber">Page number for pagination</param>
    /// <param name="pageSize">Page size for pagination</param>
    /// <param name="isArchived">Filter by archived status</param>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific team member</param>
    /// <param name="status">Optional: Filter by task status (ToDo=0, InProgress=1, Completed=2)</param>
    /// <param name="priority">Optional: Filter by task priority (Low=0, Medium=1, High=2, Critical=3)</param>
    [HttpGet("team/{managerId}")]
    [ProducesResponseType(typeof(PagedResult<TaskSummaryDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<TaskSummaryDto>>> GetTeamTasks(
        int managerId,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] bool? isArchived = null,
        [FromQuery] string? projectId = null,
        [FromQuery] int? userId = null,
        [FromQuery] TaskStatusEnum? status = null,
        [FromQuery] TaskPriorityEnum? priority = null,
        [FromQuery] string? searchQuery = null)
    {
        var result = await _taskService.GetTeamTasksAsync(managerId, pageNumber, pageSize, isArchived, projectId, userId, status, priority, searchQuery);
        return Ok(result);
    }

    /// <summary>
    /// Get all tasks for a project (for PM/GM/Admin)
    /// </summary>
    /// <param name="projectId">The project code/ID</param>
    /// <param name="requestingUserId">The user ID requesting the data (must have access to project)</param>
    /// <param name="pageNumber">Page number for pagination</param>
    /// <param name="pageSize">Page size for pagination</param>
    /// <param name="isArchived">Filter by archived status</param>
    /// <param name="status">Optional: Filter by task status (ToDo=0, InProgress=1, Completed=2)</param>
    /// <param name="priority">Optional: Filter by task priority (Low=0, Medium=1, High=2, Critical=3)</param>
    [HttpGet("project/{projectId}")]
    [ProducesResponseType(typeof(PagedResult<TaskSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResult<TaskSummaryDto>>> GetProjectTasks(
        string projectId,
        [FromHeader(Name = "X-User-Id")] int requestingUserId,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] bool? isArchived = null,
        [FromQuery] TaskStatusEnum? status = null,
        [FromQuery] TaskPriorityEnum? priority = null)
    {
        try
        {
            var result = await _taskService.GetProjectTasksAsync(projectId, requestingUserId, pageNumber, pageSize, isArchived, status, priority);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
    }

    /// <summary>
    /// Get team statistics (for PM/GM)
    /// </summary>
    /// <param name="managerId">The manager's user ID</param>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific team member</param>
    [HttpGet("team/{managerId}/statistics")]
    [ProducesResponseType(typeof(TimeTrackingStatsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<TimeTrackingStatsDto>> GetTeamStatistics(
        int managerId,
        [FromQuery] string? projectId = null,
        [FromQuery] int? userId = null)
    {
        var result = await _taskService.GetTeamStatisticsAsync(managerId, projectId, userId);
        return Ok(result);
    }

    /// <summary>
    /// Get team's task status and priority statistics (for PM/GM)
    /// </summary>
    /// <param name="managerId">The manager's user ID</param>
    [HttpGet("team/{managerId}/status-statistics")]
    [ProducesResponseType(typeof(TaskStatusStatisticsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<TaskStatusStatisticsDto>> GetTeamStatusStatistics(int managerId)
    {
        var result = await _taskService.GetTeamStatusStatisticsAsync(managerId);
        return Ok(result);
    }

    // ============================================
    // GM/Admin Endpoints - All Tasks Access
    // ============================================

    /// <summary>
    /// Get all team tasks across ALL projects (GM/Admin only)
    /// Unlike GetTeamTasks which filters by managed projects, this returns all tasks
    /// </summary>
    /// <param name="pageNumber">Page number for pagination</param>
    /// <param name="pageSize">Page size for pagination</param>
    /// <param name="isArchived">Filter by archived status</param>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific user</param>
    /// <param name="status">Optional: Filter by task status (ToDo=0, InProgress=1, Completed=2)</param>
    /// <param name="priority">Optional: Filter by task priority (Low=0, Medium=1, High=2, Critical=3)</param>
    [HttpGet("all-teams")]
    [Authorize(Roles = "GM,Admin")]
    [ProducesResponseType(typeof(PagedResult<TaskSummaryDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<TaskSummaryDto>>> GetAllTeamTasks(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] bool? isArchived = null,
        [FromQuery] string? projectId = null,
        [FromQuery] int? userId = null,
        [FromQuery] TaskStatusEnum? status = null,
        [FromQuery] TaskPriorityEnum? priority = null,
        [FromQuery] string? searchQuery = null)
    {
        var result = await _taskService.GetAllTeamTasksAsync(pageNumber, pageSize, isArchived, projectId, userId, status, priority, searchQuery);
        return Ok(result);
    }

    /// <summary>
    /// Get statistics across ALL projects (GM/Admin only)
    /// </summary>
    /// <param name="projectId">Optional: Filter by project code</param>
    /// <param name="userId">Optional: Filter by specific user</param>
    [HttpGet("all-teams/statistics")]
    [Authorize(Roles = "GM,Admin")]
    [ProducesResponseType(typeof(TimeTrackingStatsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<TimeTrackingStatsDto>> GetAllTeamStatistics(
        [FromQuery] string? projectId = null,
        [FromQuery] int? userId = null)
    {
        var result = await _taskService.GetAllTeamStatisticsAsync(projectId, userId);
        return Ok(result);
    }

    /// <summary>
    /// Get organization-wide task status and priority statistics (GM/Admin only)
    /// </summary>
    [HttpGet("all-teams/status-statistics")]
    [Authorize(Roles = "GM,Admin")]
    [ProducesResponseType(typeof(TaskStatusStatisticsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<TaskStatusStatisticsDto>> GetAllTeamStatusStatistics()
    {
        var result = await _taskService.GetAllTeamStatusStatisticsAsync();
        return Ok(result);
    }
}
