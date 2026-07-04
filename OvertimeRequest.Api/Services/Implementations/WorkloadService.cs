using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Workload;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Users;
using TaskEntity = OvertimeRequest.DataAccess.Entities.TimeTracking.Task;
using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;
using TaskPriorityEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskPriority;

namespace OvertimeRequest.Api.Services.Implementations;

/// <summary>
/// Implementation of IWorkloadService for calculating employee workload
/// </summary>
public class WorkloadService : IWorkloadService
{
    private readonly OvertimeDbContext _context;
    private readonly ILogger<WorkloadService> _logger;

    /// <summary>
    /// Standard working hours per day
    /// </summary>
    private const decimal HoursPerDay = 8m;

    public WorkloadService(
        OvertimeDbContext context,
        ILogger<WorkloadService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<WorkloadResponseDto> GetUserWorkloadAsync(
        int userId,
        DateTime startDate,
        DateTime endDate,
        int requestingUserId)
    {
        _logger.LogInformation(
            "Calculating workload for user {UserId} from {StartDate} to {EndDate}, requested by {RequestingUserId}",
            userId, startDate, endDate, requestingUserId);

        // Validate date range
        if (endDate < startDate)
        {
            throw new InvalidOperationException("End date must be greater than or equal to start date");
        }

        // Authorization check
        await ValidateAuthorizationAsync(userId, requestingUserId);

        // Get user info
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            throw new InvalidOperationException($"User with ID {userId} not found");
        }

        // Normalize dates to UTC and strip time component
        var periodStart = DateTime.SpecifyKind(startDate.Date, DateTimeKind.Utc);
        var periodEnd = DateTime.SpecifyKind(endDate.Date, DateTimeKind.Utc);

        // Get active tasks (ToDo, InProgress) for the user that overlap with the period
        var activeTasks = await _context.Tasks
            .Where(t => t.UserId == userId)
            .Where(t => !t.IsArchived)
            .Where(t => t.Status == TaskStatusEnum.ToDo || t.Status == TaskStatusEnum.InProgress)
            .Where(t => t.StartDate <= periodEnd && t.EndDate >= periodStart) // Overlap condition
            .ToListAsync();

        // Calculate work days in period (Mon-Fri)
        var workDaysInPeriod = CalculateWorkDays(periodStart, periodEnd);
        var expectedCapacityHours = workDaysInPeriod * HoursPerDay;

        // Calculate distributed workload for each task
        var workloadTasks = new List<WorkloadTaskDto>();
        decimal totalDistributedHours = 0;

        foreach (var task in activeTasks)
        {
            var (overlapDays, distributedHours) = CalculateTaskContribution(task, periodStart, periodEnd);

            if (overlapDays > 0)
            {
                workloadTasks.Add(new WorkloadTaskDto
                {
                    Id = task.Id,
                    TaskName = task.TaskName,
                    ProjectId = task.ProjectId,
                    ProjectName = task.ProjectName,
                    Status = task.Status,
                    StatusDisplay = GetStatusDisplay(task.Status),
                    Priority = task.Priority,
                    PriorityDisplay = GetPriorityDisplay(task.Priority),
                    StartDate = task.StartDate,
                    EndDate = task.EndDate,
                    EstimatedHours = task.EstimatedHours,
                    DistributedHoursInPeriod = distributedHours,
                    OverlapDays = overlapDays
                });

                totalDistributedHours += distributedHours;
            }
        }

        // Calculate utilization percentage
        decimal utilizationPercentage = expectedCapacityHours > 0
            ? Math.Round((totalDistributedHours / expectedCapacityHours) * 100, 2)
            : 0;

        // Build task overview
        var taskOverview = new TaskOverviewDto
        {
            TotalActiveTasks = workloadTasks.Count,
            CriticalCount = workloadTasks.Count(t => t.Priority == TaskPriorityEnum.Critical),
            HighCount = workloadTasks.Count(t => t.Priority == TaskPriorityEnum.High),
            MediumCount = workloadTasks.Count(t => t.Priority == TaskPriorityEnum.Medium),
            LowCount = workloadTasks.Count(t => t.Priority == TaskPriorityEnum.Low)
        };

        _logger.LogInformation(
            "Workload calculated for user {UserId}: {TaskCount} tasks, {DistributedHours}h distributed, {Utilization}% utilization",
            userId, workloadTasks.Count, totalDistributedHours, utilizationPercentage);

        return new WorkloadResponseDto
        {
            UserId = userId,
            UserName = user.DisplayName,
            PeriodStart = periodStart,
            PeriodEnd = periodEnd,
            WorkDaysInPeriod = workDaysInPeriod,
            ExpectedCapacityHours = expectedCapacityHours,
            DistributedWorkloadHours = Math.Round(totalDistributedHours, 2),
            UtilizationPercentage = utilizationPercentage,
            TaskOverview = taskOverview,
            Tasks = workloadTasks.OrderByDescending(t => t.Priority).ThenBy(t => t.StartDate).ToList()
        };
    }

    /// <summary>
    /// Validate that the requesting user has permission to view the target user's workload
    /// </summary>
    private async Task ValidateAuthorizationAsync(int targetUserId, int requestingUserId)
    {
        // Users can always view their own workload
        if (targetUserId == requestingUserId)
        {
            return;
        }

        var requestingUser = await _context.Users.FindAsync(requestingUserId);
        if (requestingUser == null)
        {
            throw new UnauthorizedAccessException("Requesting user not found");
        }

        // PM, GM, and Admin can view any user's workload
        if (requestingUser.Role == UserRole.PM ||
            requestingUser.Role == UserRole.GM ||
            requestingUser.Role == UserRole.Admin)
        {
            return;
        }

        // Regular employees can only view their own workload
        _logger.LogWarning(
            "User {RequestingUserId} with role {Role} attempted to view workload for user {TargetUserId}",
            requestingUserId, requestingUser.Role, targetUserId);
        throw new UnauthorizedAccessException("You do not have permission to view this user's workload");
    }

    /// <summary>
    /// Calculate the number of work days (Monday-Friday) in a date range
    /// </summary>
    private static int CalculateWorkDays(DateTime start, DateTime end)
    {
        if (end < start)
        {
            return 0;
        }

        int workDays = 0;
        var current = start;

        while (current <= end)
        {
            if (current.DayOfWeek != DayOfWeek.Saturday && current.DayOfWeek != DayOfWeek.Sunday)
            {
                workDays++;
            }
            current = current.AddDays(1);
        }

        return workDays;
    }

    /// <summary>
    /// Calculate a task's contribution to workload for a given period
    /// </summary>
    /// <param name="task">The task entity</param>
    /// <param name="periodStart">Period start date</param>
    /// <param name="periodEnd">Period end date</param>
    /// <returns>Tuple of (overlap days, distributed hours)</returns>
    private static (int overlapDays, decimal distributedHours) CalculateTaskContribution(
        TaskEntity task,
        DateTime periodStart,
        DateTime periodEnd)
    {
        // Handle edge case: zero or negative estimated hours
        if (task.EstimatedHours <= 0)
        {
            return (0, 0);
        }

        // Calculate total task duration in days (inclusive)
        var taskDays = (task.EndDate.Date - task.StartDate.Date).Days + 1;
        if (taskDays <= 0)
        {
            taskDays = 1; // Minimum 1 day for single-day tasks
        }

        // Calculate daily hours for this task
        var dailyHours = task.EstimatedHours / taskDays;

        // Find the overlap between task and period
        var overlapStart = task.StartDate.Date > periodStart ? task.StartDate.Date : periodStart;
        var overlapEnd = task.EndDate.Date < periodEnd ? task.EndDate.Date : periodEnd;

        // Calculate overlap days (inclusive)
        var overlapDays = (overlapEnd - overlapStart).Days + 1;
        if (overlapDays < 0)
        {
            return (0, 0);
        }

        // Calculate distributed hours for the overlap period
        var distributedHours = dailyHours * overlapDays;

        return (overlapDays, Math.Round(distributedHours, 2));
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
}
