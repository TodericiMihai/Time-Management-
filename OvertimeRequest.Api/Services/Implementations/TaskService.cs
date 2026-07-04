using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.External;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Notifications;
using OvertimeRequest.Api.Services.Projects;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Users;
using TaskEntity = OvertimeRequest.DataAccess.Entities.TimeTracking.Task;
using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;
using static OvertimeRequest.Api.Common.Constants;

namespace OvertimeRequest.Api.Services.Implementations;

/// <summary>
/// Implementation of ITaskService
/// </summary>
public class TaskService : ITaskService
{
    private readonly OvertimeDbContext _context;
    private readonly IProjectsService _projectsService;
    private readonly IReportingLineService _reportingLineService;
    private readonly ITeamsNotificationService _teamsNotify;
    private readonly ILogger<TaskService> _logger;

    public TaskService(
        OvertimeDbContext context,
        IProjectsService projectsService,
        IReportingLineService reportingLineService,
        ITeamsNotificationService teamsNotify,
        ILogger<TaskService> logger)
    {
        _context = context;
        _projectsService = projectsService;
        _reportingLineService = reportingLineService;
        _teamsNotify = teamsNotify;
        _logger = logger;
    }

    public async System.Threading.Tasks.Task<TaskResponseDto> CreateTaskAsync(int userId, CreateTaskDto dto, int? assignedByUserId = null)
    {
        _logger.LogInformation("Creating task for user {UserId} on project {ProjectId}, assigned by {AssignedBy}",
            userId, dto.ProjectId, assignedByUserId?.ToString() ?? "self");

        // Loaded upfront so we can reuse them for the notification step below
        // instead of doing two extra FindAsync round-trips post-save.
        User? assigner = null;
        User? assignee = null;

        // Case 1: Self-creation (no assignedBy or same as userId)
        if (!assignedByUserId.HasValue || assignedByUserId.Value == userId)
        {
            // Existing flow - user creates their own task
            var hasAccess = await _reportingLineService.HasAccessToProjectAsync(userId, dto.ProjectId);
            if (!hasAccess)
            {
                throw new InvalidOperationException($"User does not have access to project {dto.ProjectId}. User must be assigned to the project via a reporting line.");
            }
        }
        // Case 2: PM/GM/Admin assigning task to team member
        else
        {
            // 1. Verify assigner exists and has correct role
            assigner = await _context.Users.FindAsync(assignedByUserId.Value);
            if (assigner == null)
            {
                throw new InvalidOperationException("Assigner not found");
            }

            if (assigner.Role != UserRole.PM && assigner.Role != UserRole.GM && assigner.Role != UserRole.Admin)
            {
                _logger.LogWarning("User {AssignerId} with role {Role} attempted to assign task to user {UserId}",
                    assignedByUserId.Value, assigner.Role, userId);
                throw new UnauthorizedAccessException("Only PMs, GMs, and Admins can assign tasks to team members");
            }

            // 2. Verify assigner has access to project (is PM/manager of this project)
            var assignerHasAccess = await _reportingLineService.HasAccessToProjectAsync(assignedByUserId.Value, dto.ProjectId);
            if (!assignerHasAccess)
            {
                throw new UnauthorizedAccessException($"You do not have permission to assign tasks on project {dto.ProjectId}");
            }

            // 3. Verify target user has access to project
            var targetHasAccess = await _reportingLineService.HasAccessToProjectAsync(userId, dto.ProjectId);
            if (!targetHasAccess)
            {
                throw new InvalidOperationException($"Target user does not have access to project {dto.ProjectId}. User must be assigned to the project first.");
            }

            // Load assignee here so it's reused by the notification block below.
            assignee = await _context.Users.FindAsync(userId);

            _logger.LogInformation("PM/GM/Admin {AssignerId} assigning task to user {UserId} on project {ProjectId}",
                assignedByUserId.Value, userId, dto.ProjectId);
        }

        // Get project details from external API
        var project = await _projectsService.GetProjectByCodeAsync(dto.ProjectId);
        if (project == null)
        {
            throw new InvalidOperationException($"Project {dto.ProjectId} not found");
        }

        // Validate task dates are within project dates
        if (project.StartDate.HasValue && dto.StartDate < project.StartDate.Value.Date)
        {
            throw new InvalidOperationException("Task start date cannot be before project start date");
        }
        if (project.EndDate.HasValue && dto.EndDate > project.EndDate.Value.Date)
        {
            throw new InvalidOperationException("Task end date cannot be after project end date");
        }

        // Reject weekends and Romanian public holidays
        if (RomanianHolidays.IsNonWorkingDay(dto.StartDate))
        {
            throw new InvalidOperationException("Task start date cannot be on a weekend or holiday");
        }
        if (RomanianHolidays.IsNonWorkingDay(dto.EndDate))
        {
            throw new InvalidOperationException("Task end date cannot be on a weekend or holiday");
        }

        // Create task entity
        // For self-created tasks: user can optionally set status and priority
        // For PM/GM assigned tasks: status is always ToDo, priority can be set by assigner
        var isAssignedByOther = assignedByUserId.HasValue && assignedByUserId.Value != userId;

        var task = new TaskEntity
        {
            UserId = userId,
            ProjectId = dto.ProjectId,
            ProjectName = project.ProjectDescription,
            TaskName = dto.TaskName,
            Description = dto.Description,
            StartDate = DateTime.SpecifyKind(dto.StartDate, DateTimeKind.Utc),
            EndDate = DateTime.SpecifyKind(dto.EndDate, DateTimeKind.Utc),
            EstimatedHours = dto.EstimatedHours,
            ActualHours = 0,
            IsArchived = false,
            // Status: For assigned tasks, always start as ToDo; for self-created, use provided or default
            Status = isAssignedByOther ? TaskStatusEnum.ToDo : (dto.Status ?? TaskStatusEnum.ToDo),
            // Priority: Can be set by assigner (PM/GM) or self; defaults to Low
            Priority = dto.Priority ?? TaskPriorityEnum.Low
        };

        _context.Tasks.Add(task);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Task {TaskId} created successfully", task.Id);

        // Fire Teams notification only for PM/GM-assigned tasks (not self-created).
        // Fire-and-forget: notification failures must never break task creation.
        // assigner/assignee were loaded upfront — no extra round-trips here.
        if (isAssignedByOther)
        {
            if (assignee == null)
            {
                _logger.LogWarning("Cannot send Teams notification — assignee user {UserId} not found", userId);
            }
            else if (string.IsNullOrWhiteSpace(assignee.UPN))
            {
                _logger.LogWarning("Cannot send Teams notification — assignee {UserId} ({DisplayName}) has empty UPN",
                    userId, assignee.DisplayName);
            }
            else
            {
                _logger.LogInformation("Dispatching Teams notification to {UPN} for task {TaskId}",
                    assignee.UPN, task.Id);

                _ = _teamsNotify.NotifyTaskAssignedAsync(assignee.UPN,
                    new TaskAssignedNotification(
                        ProjectId: task.ProjectId,
                        ProjectName: task.ProjectName,
                        TaskName: task.TaskName,
                        Description: task.Description,
                        StartDate: task.StartDate,
                        EndDate: task.EndDate,
                        EstimatedHours: task.EstimatedHours,
                        Priority: task.Priority.ToString(),
                        Status: task.Status.ToString(),
                        AssignerName: assigner?.DisplayName ?? "Un manager",
                        AssigneeName: assignee.DisplayName,
                        TaskId: task.Id));
            }
        }

        return await MapToResponseDto(task, project);
    }

    public async System.Threading.Tasks.Task<TaskResponseDto> GetTaskByIdAsync(int taskId, int userId)
    {
        var task = await _context.Tasks
            .Include(t => t.User)
            .Include(t => t.TimeEntries.OrderByDescending(te => te.Date).Take(TimeTracking.RecentTimeEntriesCount))
            .FirstOrDefaultAsync(t => t.Id == taskId);

        if (task == null)
        {
            throw new InvalidOperationException($"Task {taskId} not found");
        }

        // Authorization check: ensure user owns the task
        if (task.UserId != userId)
        {
            _logger.LogWarning("User {UserId} attempted to access task {TaskId} owned by user {OwnerId}", userId, taskId, task.UserId);
            throw new UnauthorizedAccessException($"You do not have permission to access task {taskId}");
        }

        var project = await _projectsService.GetProjectByCodeAsync(task.ProjectId);

        return await MapToResponseDto(task, project);
    }

    public async System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetUserTasksAsync(
        int userId, int pageNumber, int pageSize, bool? isArchived = null, string? projectId = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null)
    {
        var query = _context.Tasks
            .Include(t => t.User)
            .Where(t => t.UserId == userId);

        if (isArchived.HasValue)
        {
            query = query.Where(t => t.IsArchived == isArchived.Value);
        }

        if (!string.IsNullOrEmpty(projectId))
        {
            query = query.Where(t => t.ProjectId == projectId);
        }

        if (status.HasValue)
        {
            query = query.Where(t => t.Status == status.Value);
        }

        if (priority.HasValue)
        {
            query = query.Where(t => t.Priority == priority.Value);
        }

        var totalCount = await query.CountAsync();

        var tasks = await query
            .OrderByDescending(t => t.UpdatedAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var dtos = tasks.Select(MapToSummaryDto).ToList();

        return new PagedResult<TaskSummaryDto>(dtos, pageNumber, pageSize, totalCount);
    }

    public async System.Threading.Tasks.Task<TaskResponseDto> UpdateTaskAsync(int taskId, int userId, UpdateTaskDto dto)
    {
        var task = await _context.Tasks.FirstOrDefaultAsync(t => t.Id == taskId);

        if (task == null)
        {
            throw new InvalidOperationException($"Task {taskId} not found");
        }

        // Authorization check - allow task owner, or PM/GM with access to the task's project
        var isTaskOwner = task.UserId == userId;
        var isAuthorizedManager = false;

        if (!isTaskOwner)
        {
            // Check if user is PM/GM with access to the task's project
            var requestingUser = await _context.Users.FindAsync(userId);
            if (requestingUser != null && (requestingUser.Role == UserRole.PM || requestingUser.Role == UserRole.GM || requestingUser.Role == UserRole.Admin))
            {
                isAuthorizedManager = await _reportingLineService.HasAccessToProjectAsync(userId, task.ProjectId);
            }
        }

        if (!isTaskOwner && !isAuthorizedManager)
        {
            _logger.LogWarning("User {UserId} attempted to update task {TaskId} owned by user {OwnerId}", userId, taskId, task.UserId);
            throw new UnauthorizedAccessException($"You do not have permission to update task {taskId}");
        }

        if (task.IsArchived)
        {
            throw new InvalidOperationException("Cannot update archived task");
        }

        // Cannot edit completed tasks
        if (task.Status == TaskStatusEnum.Completed)
        {
            throw new InvalidOperationException("Cannot update a completed task");
        }

        // Only update fields that are provided (partial update support)
        if (dto.TaskName != null)
        {
            task.TaskName = dto.TaskName;
        }

        if (dto.Description != null)
        {
            task.Description = dto.Description;
        }

        if (dto.StartDate.HasValue)
        {
            // Only enforce the non-working-day rule when the date actually changes,
            // so legacy tasks already on a weekend/holiday remain editable in other fields.
            if (dto.StartDate.Value.Date != task.StartDate.Date
                && RomanianHolidays.IsNonWorkingDay(dto.StartDate.Value))
            {
                throw new InvalidOperationException("Task start date cannot be on a weekend or holiday");
            }
            task.StartDate = DateTime.SpecifyKind(dto.StartDate.Value, DateTimeKind.Utc);
        }

        if (dto.EndDate.HasValue)
        {
            if (dto.EndDate.Value.Date != task.EndDate.Date
                && RomanianHolidays.IsNonWorkingDay(dto.EndDate.Value))
            {
                throw new InvalidOperationException("Task end date cannot be on a weekend or holiday");
            }
            task.EndDate = DateTime.SpecifyKind(dto.EndDate.Value, DateTimeKind.Utc);
        }

        if (dto.EstimatedHours.HasValue)
        {
            task.EstimatedHours = dto.EstimatedHours.Value;
        }

        // BUSINESS RULE: Only task owner can change status
        // PM/GM can edit task details but not change status
        if (dto.Status.HasValue)
        {
            if (!isTaskOwner)
            {
                _logger.LogWarning("User {UserId} (manager) attempted to change status of task {TaskId} owned by user {OwnerId}", userId, taskId, task.UserId);
                throw new InvalidOperationException("Only the task owner can change the task status");
            }

            var currentStatus = task.Status;
            var newStatus = dto.Status.Value;

            // Cannot change from Completed to any other status
            if (currentStatus == TaskStatusEnum.Completed && newStatus != TaskStatusEnum.Completed)
            {
                throw new InvalidOperationException("Cannot change status of a completed task");
            }

            // Cannot go backwards from InProgress to ToDo
            if (currentStatus == TaskStatusEnum.InProgress && newStatus == TaskStatusEnum.ToDo)
            {
                throw new InvalidOperationException("Cannot change status from In Progress back to To Do");
            }

            task.Status = newStatus;
            _logger.LogInformation("Task {TaskId} status updated to {Status} by user {UserId}",
                taskId, newStatus, userId);
        }

        // PM/GM can change priority for team members' tasks
        if (dto.Priority.HasValue)
        {
            task.Priority = dto.Priority.Value;
            _logger.LogInformation("Task {TaskId} priority updated to {Priority} by user {UserId}",
                taskId, dto.Priority.Value, userId);
        }

        await _context.SaveChangesAsync();

        var project = await _projectsService.GetProjectByCodeAsync(task.ProjectId);
        return await MapToResponseDto(task, project);
    }

    public async System.Threading.Tasks.Task ArchiveTaskAsync(int taskId, int userId)
    {
        var task = await _context.Tasks.FirstOrDefaultAsync(t => t.Id == taskId);

        if (task == null)
        {
            throw new InvalidOperationException($"Task {taskId} not found");
        }

        // Authorization check
        if (task.UserId != userId)
        {
            _logger.LogWarning("User {UserId} attempted to archive task {TaskId} owned by user {OwnerId}", userId, taskId, task.UserId);
            throw new UnauthorizedAccessException($"You do not have permission to archive task {taskId}");
        }

        task.IsArchived = true;
        task.ArchivedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Task {TaskId} archived", taskId);
    }

    public async System.Threading.Tasks.Task UnarchiveTaskAsync(int taskId, int userId)
    {
        var task = await _context.Tasks.FirstOrDefaultAsync(t => t.Id == taskId);

        if (task == null)
        {
            throw new InvalidOperationException($"Task {taskId} not found");
        }

        // Authorization check
        if (task.UserId != userId)
        {
            _logger.LogWarning("User {UserId} attempted to unarchive task {TaskId} owned by user {OwnerId}", userId, taskId, task.UserId);
            throw new UnauthorizedAccessException($"You do not have permission to unarchive task {taskId}");
        }

        task.IsArchived = false;
        task.ArchivedAt = null;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Task {TaskId} unarchived", taskId);
    }

    public async System.Threading.Tasks.Task DeleteTaskAsync(int taskId, int userId)
    {
        var task = await _context.Tasks.FirstOrDefaultAsync(t => t.Id == taskId);

        if (task == null)
        {
            throw new InvalidOperationException($"Task {taskId} not found");
        }

        // Authorization check
        if (task.UserId != userId)
        {
            _logger.LogWarning("User {UserId} attempted to delete task {TaskId} owned by user {OwnerId}", userId, taskId, task.UserId);
            throw new UnauthorizedAccessException($"You do not have permission to delete task {taskId}");
        }

        _context.Tasks.Remove(task);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Task {TaskId} deleted", taskId);
    }

    public async System.Threading.Tasks.Task<List<string>> GetAuthorizedProjectsAsync(int userId)
    {
        // Delegate to ReportingLineService to get all projects user has access to
        return await _reportingLineService.GetUserProjectsAsync(userId);
    }

    public async System.Threading.Tasks.Task<TimeTrackingStatsDto> GetUserStatisticsAsync(int userId)
    {
        var tasks = await _context.Tasks.Where(t => t.UserId == userId).ToListAsync();

        var now = DateTime.UtcNow;
        var today = now.Date;
        var startOfWeek = now.Date.AddDays(-(int)now.DayOfWeek);
        var startOfMonth = new DateTime(now.Year, now.Month, 1);

        var timeEntries = await _context.TimeEntries
            .Where(te => te.UserId == userId)
            .ToListAsync();

        var hoursToday = timeEntries.Where(te => te.Date >= today && te.Date < today.AddDays(1)).Sum(te => te.Hours);
        var hoursThisWeek = timeEntries.Where(te => te.Date >= startOfWeek).Sum(te => te.Hours);
        var hoursThisMonth = timeEntries.Where(te => te.Date >= startOfMonth).Sum(te => te.Hours);

        var projectBreakdown = await BuildProjectBreakdownAsync(tasks);

        return new TimeTrackingStatsDto
        {
            TotalTasks = tasks.Count,
            ActiveTasks = tasks.Count(t => !t.IsArchived),
            ArchivedTasks = tasks.Count(t => t.IsArchived),
            TotalProjects = tasks.Select(t => t.ProjectId).Distinct().Count(),
            TotalEstimatedHours = tasks.Sum(t => t.EstimatedHours),
            TotalActualHours = tasks.Sum(t => t.ActualHours),
            TotalHoursToday = hoursToday,
            TotalHoursThisWeek = hoursThisWeek,
            TotalHoursThisMonth = hoursThisMonth,
            ProjectBreakdown = projectBreakdown
        };
    }

    public async System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetTeamTasksAsync(
        int managerId, int pageNumber, int pageSize, bool? isArchived = null,
        string? projectId = null, int? userId = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null,
        string? searchQuery = null)
    {
        // Step 1: Get all projects managed by this user (where they are the ProjectManager)
        var managedProjectCodes = await _context.Projects
            .Where(p => p.ProjectManagerId == managerId && !p.IsArchived)
            .Select(p => p.ProjectCode)
            .ToListAsync();

        // Step 2: Get all team members assigned to these projects via ProjectAssignments
        var teamMemberIds = await _context.ProjectAssignments
            .Where(pa => managedProjectCodes.Contains(pa.ProjectCode) && pa.RemovedAt == null)
            .Select(pa => pa.UserId)
            .Distinct()
            .ToListAsync();

        // Step 2b: Include the manager themselves in the team members list
        // This ensures PM's own tasks on their managed projects are included
        if (!teamMemberIds.Contains(managerId))
        {
            teamMemberIds.Add(managerId);
        }

        // Step 3: Build query for tasks
        IQueryable<TaskEntity> query;

        if (!string.IsNullOrEmpty(projectId))
        {
            // When filtering by project, get tasks for that specific project
            // but only for team members assigned to that project (including the manager)
            var projectTeamMembers = await _context.ProjectAssignments
                .Where(pa => pa.ProjectCode == projectId && pa.RemovedAt == null)
                .Select(pa => pa.UserId)
                .Distinct()
                .ToListAsync();

            // Include the manager if they manage this project
            var isManagerOfProject = await _context.Projects
                .AnyAsync(p => p.ProjectCode == projectId && p.ProjectManagerId == managerId);
            if (isManagerOfProject && !projectTeamMembers.Contains(managerId))
            {
                projectTeamMembers.Add(managerId);
            }

            query = _context.Tasks
                .Include(t => t.User)
                .Where(t => t.ProjectId == projectId && projectTeamMembers.Contains(t.UserId));
        }
        else
        {
            // No project filter - show all tasks from team members across all managed projects
            query = _context.Tasks
                .Include(t => t.User)
                .Where(t => teamMemberIds.Contains(t.UserId) && managedProjectCodes.Contains(t.ProjectId));
        }

        // Apply archived filter
        if (isArchived.HasValue)
        {
            query = query.Where(t => t.IsArchived == isArchived.Value);
        }

        // Apply user filter
        if (userId.HasValue)
        {
            query = query.Where(t => t.UserId == userId.Value);
        }

        // Apply status filter
        if (status.HasValue)
        {
            query = query.Where(t => t.Status == status.Value);
        }

        // Apply priority filter
        if (priority.HasValue)
        {
            query = query.Where(t => t.Priority == priority.Value);
        }

        // Apply search filter (task name, project name, or project code)
        if (!string.IsNullOrWhiteSpace(searchQuery))
        {
            var trimmed = searchQuery.Trim();
            query = query.Where(t =>
                EF.Functions.ILike(t.TaskName, $"%{trimmed}%") ||
                EF.Functions.ILike(t.ProjectName, $"%{trimmed}%") ||
                EF.Functions.ILike(t.ProjectId, $"%{trimmed}%"));
        }

        var totalCount = await query.CountAsync();

        var tasks = await query
            .OrderByDescending(t => t.UpdatedAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var dtos = tasks.Select(MapToSummaryDto).ToList();

        return new PagedResult<TaskSummaryDto>(dtos, pageNumber, pageSize, totalCount);
    }

    public async System.Threading.Tasks.Task<TimeTrackingStatsDto> GetTeamStatisticsAsync(int managerId, string? projectId = null, int? userId = null)
    {
        // Step 1: Get all projects managed by this user (where they are the ProjectManager)
        var managedProjectCodes = await _context.Projects
            .Where(p => p.ProjectManagerId == managerId && !p.IsArchived)
            .Select(p => p.ProjectCode)
            .ToListAsync();

        // Step 2: Determine team members in scope
        List<int> scopedTeamMemberIds;

        if (!string.IsNullOrEmpty(projectId))
        {
            // When filtering by project, get team members assigned to that specific project
            scopedTeamMemberIds = await _context.ProjectAssignments
                .Where(pa => pa.ProjectCode == projectId && pa.RemovedAt == null)
                .Select(pa => pa.UserId)
                .Distinct()
                .ToListAsync();

            // Include the manager if they manage this project
            var isManagerOfProject = await _context.Projects
                .AnyAsync(p => p.ProjectCode == projectId && p.ProjectManagerId == managerId);
            if (isManagerOfProject && !scopedTeamMemberIds.Contains(managerId))
            {
                scopedTeamMemberIds.Add(managerId);
            }
        }
        else
        {
            // No project filter - get all team members across all managed projects
            scopedTeamMemberIds = await _context.ProjectAssignments
                .Where(pa => managedProjectCodes.Contains(pa.ProjectCode) && pa.RemovedAt == null)
                .Select(pa => pa.UserId)
                .Distinct()
                .ToListAsync();

            // Include the manager themselves
            if (!scopedTeamMemberIds.Contains(managerId))
            {
                scopedTeamMemberIds.Add(managerId);
            }
        }

        // Step 3: Build task query with filters
        var projectCodesToFilter = !string.IsNullOrEmpty(projectId)
            ? new List<string> { projectId }
            : managedProjectCodes;

        var tasksQuery = _context.Tasks
            .Where(t => scopedTeamMemberIds.Contains(t.UserId) && projectCodesToFilter.Contains(t.ProjectId));

        if (userId.HasValue)
        {
            tasksQuery = tasksQuery.Where(t => t.UserId == userId.Value);
        }

        var tasks = await tasksQuery.ToListAsync();

        var now = DateTime.UtcNow;
        var today = now.Date;
        var startOfWeek = now.Date.AddDays(-(int)now.DayOfWeek);
        var startOfMonth = new DateTime(now.Year, now.Month, 1);

        // Get time entries for scoped tasks
        var taskIds = tasks.Select(t => t.Id).ToList();
        var timeEntries = await _context.TimeEntries
            .Where(te => taskIds.Contains(te.TaskId))
            .ToListAsync();

        var hoursToday = timeEntries.Where(te => te.Date >= today && te.Date < today.AddDays(1)).Sum(te => te.Hours);
        var hoursThisWeek = timeEntries.Where(te => te.Date >= startOfWeek).Sum(te => te.Hours);
        var hoursThisMonth = timeEntries.Where(te => te.Date >= startOfMonth).Sum(te => te.Hours);

        var activeTasks = tasks.Where(t => !t.IsArchived).ToList();
        var archivedTasks = tasks.Where(t => t.IsArchived).ToList();

        var projectBreakdown = await BuildProjectBreakdownAsync(tasks);

        // Get team member details (always return all scoped members, regardless of userId filter)
        var teamMembers = await _context.Users
            .Where(u => scopedTeamMemberIds.Contains(u.Id))
            .Select(u => new TeamMemberDto
            {
                UserId = u.Id,
                UserName = u.DisplayName
            })
            .ToListAsync();

        return new TimeTrackingStatsDto
        {
            TotalTasks = tasks.Count,
            ActiveTasks = activeTasks.Count,
            ArchivedTasks = archivedTasks.Count,
            TotalProjects = tasks.Select(t => t.ProjectId).Distinct().Count(),
            TotalEstimatedHours = tasks.Sum(t => t.EstimatedHours),
            TotalActualHours = tasks.Sum(t => t.ActualHours),
            ActiveEstimatedHours = activeTasks.Sum(t => t.EstimatedHours),
            ActiveActualHours = activeTasks.Sum(t => t.ActualHours),
            ArchivedEstimatedHours = archivedTasks.Sum(t => t.EstimatedHours),
            ArchivedActualHours = archivedTasks.Sum(t => t.ActualHours),
            TeamMemberCount = teamMembers.Count,
            TeamMembers = teamMembers,
            TotalHoursToday = hoursToday,
            TotalHoursThisWeek = hoursThisWeek,
            TotalHoursThisMonth = hoursThisMonth,
            ProjectBreakdown = projectBreakdown
        };
    }

    public async System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetAllTeamTasksAsync(
        int pageNumber, int pageSize, bool? isArchived = null,
        string? projectId = null, int? userId = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null,
        string? searchQuery = null)
    {
        // This method returns ALL tasks across all projects for GM/Admin view
        // No manager-based filtering - shows everything

        IQueryable<TaskEntity> query = _context.Tasks
            .Include(t => t.User);

        // Apply project filter
        if (!string.IsNullOrEmpty(projectId))
        {
            query = query.Where(t => t.ProjectId == projectId);
        }

        // Apply archived filter
        if (isArchived.HasValue)
        {
            query = query.Where(t => t.IsArchived == isArchived.Value);
        }

        // Apply user filter
        if (userId.HasValue)
        {
            query = query.Where(t => t.UserId == userId.Value);
        }

        // Apply status filter
        if (status.HasValue)
        {
            query = query.Where(t => t.Status == status.Value);
        }

        // Apply priority filter
        if (priority.HasValue)
        {
            query = query.Where(t => t.Priority == priority.Value);
        }

        // Apply search filter (task name, project name, or project code)
        if (!string.IsNullOrWhiteSpace(searchQuery))
        {
            var trimmed = searchQuery.Trim();
            query = query.Where(t =>
                EF.Functions.ILike(t.TaskName, $"%{trimmed}%") ||
                EF.Functions.ILike(t.ProjectName, $"%{trimmed}%") ||
                EF.Functions.ILike(t.ProjectId, $"%{trimmed}%"));
        }

        var totalCount = await query.CountAsync();

        var tasks = await query
            .OrderByDescending(t => t.UpdatedAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var dtos = tasks.Select(MapToSummaryDto).ToList();

        _logger.LogInformation("GetAllTeamTasks: Retrieved {Count} tasks (total: {Total})",
            dtos.Count, totalCount);

        return new PagedResult<TaskSummaryDto>(dtos, pageNumber, pageSize, totalCount);
    }

    public async System.Threading.Tasks.Task<TimeTrackingStatsDto> GetAllTeamStatisticsAsync(string? projectId = null, int? userId = null)
    {
        // Build task query with optional filters
        IQueryable<TaskEntity> tasksQuery = _context.Tasks;

        if (!string.IsNullOrEmpty(projectId))
        {
            tasksQuery = tasksQuery.Where(t => t.ProjectId == projectId);
        }

        if (userId.HasValue)
        {
            tasksQuery = tasksQuery.Where(t => t.UserId == userId.Value);
        }

        var tasks = await tasksQuery.ToListAsync();

        var now = DateTime.UtcNow;
        var today = now.Date;
        var startOfWeek = now.Date.AddDays(-(int)now.DayOfWeek);
        var startOfMonth = new DateTime(now.Year, now.Month, 1);

        // Get time entries for scoped tasks
        var taskIds = tasks.Select(t => t.Id).ToList();
        var timeEntries = await _context.TimeEntries
            .Where(te => taskIds.Contains(te.TaskId))
            .ToListAsync();

        var hoursToday = timeEntries.Where(te => te.Date >= today && te.Date < today.AddDays(1)).Sum(te => te.Hours);
        var hoursThisWeek = timeEntries.Where(te => te.Date >= startOfWeek).Sum(te => te.Hours);
        var hoursThisMonth = timeEntries.Where(te => te.Date >= startOfMonth).Sum(te => te.Hours);

        var activeTasks = tasks.Where(t => !t.IsArchived).ToList();
        var archivedTasks = tasks.Where(t => t.IsArchived).ToList();

        var projectBreakdown = await BuildProjectBreakdownAsync(tasks);

        // Get team member details - scoped to project if filtered
        IQueryable<OvertimeRequest.DataAccess.Entities.Users.User> membersQuery;

        if (!string.IsNullOrEmpty(projectId))
        {
            // Get members assigned to this specific project
            var projectMemberIds = await _context.ProjectAssignments
                .Where(pa => pa.ProjectCode == projectId && pa.RemovedAt == null)
                .Select(pa => pa.UserId)
                .Distinct()
                .ToListAsync();

            membersQuery = _context.Users.Where(u => projectMemberIds.Contains(u.Id));
        }
        else
        {
            // Get all users who have tasks
            var userIdsWithTasks = tasks.Select(t => t.UserId).Distinct().ToList();
            membersQuery = _context.Users.Where(u => userIdsWithTasks.Contains(u.Id));
        }

        // Note: do NOT filter membersQuery by userId — the dropdown needs all members

        var teamMembers = await membersQuery
            .Select(u => new TeamMemberDto
            {
                UserId = u.Id,
                UserName = u.DisplayName
            })
            .ToListAsync();

        _logger.LogInformation("GetAllTeamStatistics: Computed statistics for {TaskCount} tasks across {ProjectCount} projects",
            tasks.Count, projectBreakdown.Count);

        return new TimeTrackingStatsDto
        {
            TotalTasks = tasks.Count,
            ActiveTasks = activeTasks.Count,
            ArchivedTasks = archivedTasks.Count,
            TotalProjects = tasks.Select(t => t.ProjectId).Distinct().Count(),
            TotalEstimatedHours = tasks.Sum(t => t.EstimatedHours),
            TotalActualHours = tasks.Sum(t => t.ActualHours),
            ActiveEstimatedHours = activeTasks.Sum(t => t.EstimatedHours),
            ActiveActualHours = activeTasks.Sum(t => t.ActualHours),
            ArchivedEstimatedHours = archivedTasks.Sum(t => t.EstimatedHours),
            ArchivedActualHours = archivedTasks.Sum(t => t.ActualHours),
            TeamMemberCount = teamMembers.Count,
            TeamMembers = teamMembers,
            TotalHoursToday = hoursToday,
            TotalHoursThisWeek = hoursThisWeek,
            TotalHoursThisMonth = hoursThisMonth,
            ProjectBreakdown = projectBreakdown
        };
    }

    public async System.Threading.Tasks.Task<PagedResult<TaskSummaryDto>> GetProjectTasksAsync(
        string projectId, int requestingUserId, int pageNumber, int pageSize, bool? isArchived = null,
        TaskStatusEnum? status = null, TaskPriorityEnum? priority = null)
    {
        // Step 1: Authorization - verify requesting user has access to the project
        var requestingUser = await _context.Users.FindAsync(requestingUserId);
        if (requestingUser == null)
        {
            throw new UnauthorizedAccessException("User not found");
        }

        // Admin and GM can see all project tasks
        // PM can only see tasks for projects they manage or have access to
        if (requestingUser.Role != UserRole.Admin && requestingUser.Role != UserRole.GM)
        {
            var hasAccess = await _reportingLineService.HasAccessToProjectAsync(requestingUserId, projectId);
            if (!hasAccess)
            {
                _logger.LogWarning("User {UserId} with role {Role} attempted to view tasks for project {ProjectId} without access",
                    requestingUserId, requestingUser.Role, projectId);
                throw new UnauthorizedAccessException($"You do not have permission to view tasks for project {projectId}");
            }
        }

        // Step 2: Query tasks for the project
        var query = _context.Tasks
            .Include(t => t.User)
            .Where(t => t.ProjectId == projectId);

        if (isArchived.HasValue)
        {
            query = query.Where(t => t.IsArchived == isArchived.Value);
        }

        // Apply status filter
        if (status.HasValue)
        {
            query = query.Where(t => t.Status == status.Value);
        }

        // Apply priority filter
        if (priority.HasValue)
        {
            query = query.Where(t => t.Priority == priority.Value);
        }

        var totalCount = await query.CountAsync();

        var tasks = await query
            .OrderByDescending(t => t.UpdatedAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var dtos = tasks.Select(MapToSummaryDto).ToList();

        _logger.LogInformation("User {UserId} retrieved {TaskCount} tasks for project {ProjectId}",
            requestingUserId, dtos.Count, projectId);

        return new PagedResult<TaskSummaryDto>(dtos, pageNumber, pageSize, totalCount);
    }

    // Helper methods

    private async System.Threading.Tasks.Task<TaskResponseDto> MapToResponseDto(TaskEntity task, ProjectDto? project)
    {
        var user = task.User ?? await _context.Users.FindAsync(task.UserId);

        var timeEntries = task.TimeEntries?.Select(te => new TimeEntryResponseDto
        {
            Id = te.Id,
            TaskId = te.TaskId,
            TaskName = task.TaskName,
            UserId = te.UserId,
            UserName = user?.DisplayName ?? "",
            Date = te.Date,
            Hours = te.Hours,
            Notes = te.Notes,
            CreatedAt = te.CreatedAt,
            UpdatedAt = te.UpdatedAt
        }).ToList() ?? new List<TimeEntryResponseDto>();

        return new TaskResponseDto
        {
            Id = task.Id,
            UserId = task.UserId,
            UserName = user?.DisplayName ?? "",
            ProjectId = task.ProjectId,
            ProjectName = task.ProjectName,
            ProjectCode = project?.ProjectCode ?? task.ProjectId,
            ProjectDescription = project?.ProjectDescription ?? task.ProjectName,
            ProjectStartDate = project?.StartDate,
            ProjectEndDate = project?.EndDate,
            TaskName = task.TaskName,
            Description = task.Description,
            StartDate = task.StartDate,
            EndDate = task.EndDate,
            EstimatedHours = task.EstimatedHours,
            ActualHours = task.ActualHours,
            IsArchived = task.IsArchived,
            Status = task.Status,
            StatusDisplay = GetStatusDisplay(task.Status),
            Priority = task.Priority,
            PriorityDisplay = GetPriorityDisplay(task.Priority),
            CreatedAt = task.CreatedAt,
            UpdatedAt = task.UpdatedAt,
            ArchivedAt = task.ArchivedAt,
            RecentTimeEntries = timeEntries
        };
    }

    private TaskSummaryDto MapToSummaryDto(TaskEntity task)
    {
        return new TaskSummaryDto
        {
            Id = task.Id,
            UserId = task.UserId,
            UserName = task.User?.DisplayName ?? "Unknown",
            ProjectId = task.ProjectId,
            ProjectName = task.ProjectName,
            TaskName = task.TaskName,
            Description = task.Description,
            StartDate = task.StartDate,
            EndDate = task.EndDate,
            EstimatedHours = task.EstimatedHours,
            ActualHours = task.ActualHours,
            IsArchived = task.IsArchived,
            Status = task.Status,
            StatusDisplay = GetStatusDisplay(task.Status),
            Priority = task.Priority,
            PriorityDisplay = GetPriorityDisplay(task.Priority)
        };
    }

    private static string GetStatusDisplay(TaskStatusEnum status)
    {
        return status switch
        {
            TaskStatusEnum.ToDo => "To Do",
            TaskStatusEnum.InProgress => "In Progress",
            TaskStatusEnum.Completed => "Completed",
            _ => status.ToString()
        };
    }

    private static string GetPriorityDisplay(TaskPriorityEnum priority)
    {
        return priority switch
        {
            TaskPriorityEnum.Low => "Low",
            TaskPriorityEnum.Medium => "Medium",
            TaskPriorityEnum.High => "High",
            TaskPriorityEnum.Critical => "Critical",
            _ => priority.ToString()
        };
    }

    // Status statistics methods

    public async System.Threading.Tasks.Task<TaskStatusStatisticsDto> GetUserStatusStatisticsAsync(int userId)
    {
        var tasks = await _context.Tasks
            .Where(t => t.UserId == userId && !t.IsArchived)
            .ToListAsync();

        return BuildStatusStatistics(tasks);
    }

    public async System.Threading.Tasks.Task<TaskStatusStatisticsDto> GetTeamStatusStatisticsAsync(int managerId)
    {
        // Get all projects managed by this user
        var managedProjectCodes = await _context.Projects
            .Where(p => p.ProjectManagerId == managerId && !p.IsArchived)
            .Select(p => p.ProjectCode)
            .ToListAsync();

        // Get all team members assigned to these projects
        var teamMemberIds = await _context.ProjectAssignments
            .Where(pa => managedProjectCodes.Contains(pa.ProjectCode) && pa.RemovedAt == null)
            .Select(pa => pa.UserId)
            .Distinct()
            .ToListAsync();

        // Include manager in team members
        if (!teamMemberIds.Contains(managerId))
        {
            teamMemberIds.Add(managerId);
        }

        var tasks = await _context.Tasks
            .Where(t => teamMemberIds.Contains(t.UserId) && managedProjectCodes.Contains(t.ProjectId) && !t.IsArchived)
            .ToListAsync();

        return BuildStatusStatistics(tasks);
    }

    public async System.Threading.Tasks.Task<TaskStatusStatisticsDto> GetAllTeamStatusStatisticsAsync()
    {
        var tasks = await _context.Tasks
            .Where(t => !t.IsArchived)
            .ToListAsync();

        return BuildStatusStatistics(tasks);
    }

    private static TaskStatusStatisticsDto BuildStatusStatistics(List<TaskEntity> tasks)
    {
        var stats = new TaskStatusStatisticsDto
        {
            TotalTasks = tasks.Count,
            ToDoCount = tasks.Count(t => t.Status == TaskStatusEnum.ToDo),
            InProgressCount = tasks.Count(t => t.Status == TaskStatusEnum.InProgress),
            CompletedCount = tasks.Count(t => t.Status == TaskStatusEnum.Completed),
            LowPriorityCount = tasks.Count(t => t.Priority == TaskPriorityEnum.Low),
            MediumPriorityCount = tasks.Count(t => t.Priority == TaskPriorityEnum.Medium),
            HighPriorityCount = tasks.Count(t => t.Priority == TaskPriorityEnum.High),
            CriticalPriorityCount = tasks.Count(t => t.Priority == TaskPriorityEnum.Critical),
            StatusPriorityMatrix = new Dictionary<string, Dictionary<string, int>>()
        };

        // Build the status-priority matrix
        var statuses = new[] { TaskStatusEnum.ToDo, TaskStatusEnum.InProgress, TaskStatusEnum.Completed };
        var priorities = new[] { TaskPriorityEnum.Low, TaskPriorityEnum.Medium, TaskPriorityEnum.High, TaskPriorityEnum.Critical };

        foreach (var status in statuses)
        {
            var statusName = status.ToString();
            stats.StatusPriorityMatrix[statusName] = new Dictionary<string, int>();

            foreach (var priority in priorities)
            {
                var priorityName = priority.ToString();
                stats.StatusPriorityMatrix[statusName][priorityName] =
                    tasks.Count(t => t.Status == status && t.Priority == priority);
            }
        }

        return stats;
    }

    /// <summary>
    /// Groups tasks by project and builds a list of <see cref="ProjectTimeDto"/> with the IsArchived flag resolved.
    /// </summary>
    private async System.Threading.Tasks.Task<List<ProjectTimeDto>> BuildProjectBreakdownAsync(List<TaskEntity> tasks)
    {
        var archivedProjectCodes = await GetArchivedProjectCodesAsync(tasks.Select(t => t.ProjectId));

        return tasks
            .GroupBy(t => new { t.ProjectId, t.ProjectName })
            .Select(g => new ProjectTimeDto
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                TaskCount = g.Count(),
                TotalHours = g.Sum(t => t.ActualHours),
                EstimatedHours = g.Sum(t => t.EstimatedHours),
                IsArchived = archivedProjectCodes.Contains(g.Key.ProjectId) || g.All(t => t.IsArchived)
            })
            .ToList();
    }

    /// <summary>
    /// Returns the subset of <paramref name="projectCodes"/> whose Project entity is archived.
    /// </summary>
    private async System.Threading.Tasks.Task<HashSet<string>> GetArchivedProjectCodesAsync(IEnumerable<string> projectCodes)
    {
        var codes = projectCodes.Distinct().ToList();
        if (codes.Count == 0)
        {
            return new HashSet<string>();
        }

        var archived = await _context.Projects
            .Where(p => codes.Contains(p.ProjectCode) && p.IsArchived)
            .Select(p => p.ProjectCode)
            .ToListAsync();

        return archived.ToHashSet();
    }
}
