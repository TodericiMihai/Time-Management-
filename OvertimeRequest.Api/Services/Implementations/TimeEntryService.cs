using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.TimeTracking;
using OvertimeRequest.DataAccess.Entities.Users;
using TaskEntity = OvertimeRequest.DataAccess.Entities.TimeTracking.Task;
using TaskStatusEnum = OvertimeRequest.DataAccess.Entities.TimeTracking.TaskStatus;

namespace OvertimeRequest.Api.Services.Implementations;

/// <summary>
/// Implementation of ITimeEntryService
/// </summary>
public class TimeEntryService : ITimeEntryService
{
    private readonly OvertimeDbContext _context;
    private readonly ILogger<TimeEntryService> _logger;

    public TimeEntryService(
        OvertimeDbContext context,
        ILogger<TimeEntryService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async System.Threading.Tasks.Task<TimeEntryResponseDto> CreateTimeEntryAsync(int userId, CreateTimeEntryDto dto)
    {
        _logger.LogInformation("Creating time entry for user {UserId} on task {TaskId}", userId, dto.TaskId);

        // Validate task exists and belongs to user (Authorization check)
        var task = await _context.Tasks
            .FirstOrDefaultAsync(t => t.Id == dto.TaskId && t.UserId == userId);

        if (task == null)
        {
            _logger.LogWarning("User {UserId} attempted to create time entry for unauthorized task {TaskId}", userId, dto.TaskId);
            throw new UnauthorizedAccessException($"Task {dto.TaskId} not found or you do not have permission to add time entries to this task");
        }

        // Validate task is not archived
        if (task.IsArchived)
        {
            throw new InvalidOperationException("Cannot add time entries to archived tasks");
        }

        var entryDate = DateTime.SpecifyKind(dto.Date.Date, DateTimeKind.Utc);

        // Validate entry date is within task date range
        if (entryDate < task.StartDate.Date)
        {
            throw new InvalidOperationException(
                $"Time entry date ({entryDate:yyyy-MM-dd}) cannot be before task start date ({task.StartDate:yyyy-MM-dd})");
        }

        if (entryDate > task.EndDate.Date)
        {
            throw new InvalidOperationException(
                $"Time entry date ({entryDate:yyyy-MM-dd}) cannot be after task end date ({task.EndDate:yyyy-MM-dd})");
        }

        // Always create a new entry (allows multiple entries per task per day)
        var entry = new TimeEntry
        {
            TaskId = dto.TaskId,
            UserId = userId,
            Date = entryDate,
            Hours = dto.Hours,
            Notes = dto.Notes
        };

        _context.TimeEntries.Add(entry);

        // Update task's actual hours
        task.ActualHours += dto.Hours;

        // Auto-transition: If task is ToDo, change to InProgress when first time entry is added
        // Note: We do NOT auto-transition to Completed even if hours exceed estimate
        if (task.Status == TaskStatusEnum.ToDo)
        {
            task.Status = TaskStatusEnum.InProgress;
            _logger.LogInformation("Task {TaskId} auto-transitioned from ToDo to InProgress due to time entry", dto.TaskId);
        }

        _logger.LogInformation("Created new time entry for task {TaskId} with {Hours} hours", dto.TaskId, dto.Hours);

        await _context.SaveChangesAsync();

        return await MapToDto(entry);
    }

    public async System.Threading.Tasks.Task<TimeEntryResponseDto> GetTimeEntryByIdAsync(int entryId, int userId)
    {
        var entry = await _context.TimeEntries
            .Include(te => te.Task)
            .Include(te => te.User)
            .FirstOrDefaultAsync(te => te.Id == entryId && te.UserId == userId);

        if (entry == null)
        {
            throw new InvalidOperationException($"Time entry {entryId} not found or access denied");
        }

        return await MapToDto(entry);
    }

    public async System.Threading.Tasks.Task<PagedResult<TimeEntryResponseDto>> GetTaskTimeEntriesAsync(
        int taskId, int userId, int pageNumber, int pageSize)
    {
        // Get the task to verify it exists and check authorization
        var task = await _context.Tasks.FirstOrDefaultAsync(t => t.Id == taskId);
        if (task == null)
        {
            throw new InvalidOperationException($"Task {taskId} not found");
        }

        // Check if user is GM or Admin - they can view all time entries
        var requestingUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        var isGMOrAdmin = requestingUser?.Role == UserRole.GM || requestingUser?.Role == UserRole.Admin;

        // Authorization: Owner, Project Manager, or GM/Admin
        var isOwner = task.UserId == userId;

        // Check if user is a project manager of the task's project
        // This allows PMs to view time entries for tasks on projects they manage
        var isProjectManager = await _context.Projects
            .AnyAsync(p => p.ProjectCode == task.ProjectId && p.ProjectManagerId == userId && !p.IsArchived);

        if (!isOwner && !isProjectManager && !isGMOrAdmin)
        {
            throw new InvalidOperationException($"Task {taskId} not found or access denied");
        }

        var query = _context.TimeEntries
            .Include(te => te.Task)
            .Include(te => te.User)
            .Where(te => te.TaskId == taskId);

        var totalCount = await query.CountAsync();

        var entries = await query
            .OrderByDescending(te => te.Date)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var dtos = new List<TimeEntryResponseDto>();
        foreach (var entry in entries)
        {
            dtos.Add(await MapToDto(entry));
        }

        return new PagedResult<TimeEntryResponseDto>(dtos, pageNumber, pageSize, totalCount);
    }

    public async System.Threading.Tasks.Task<List<TimeEntryResponseDto>> GetUserTimeEntriesByDateRangeAsync(
        int userId, DateTime startDate, DateTime endDate)
    {
        var start = DateTime.SpecifyKind(startDate.Date, DateTimeKind.Utc);
        var end = DateTime.SpecifyKind(endDate.Date, DateTimeKind.Utc);

        var entries = await _context.TimeEntries
            .Include(te => te.Task)
            .Include(te => te.User)
            .Where(te => te.UserId == userId && te.Date >= start && te.Date <= end)
            .OrderByDescending(te => te.Date)
            .ToListAsync();

        var dtos = new List<TimeEntryResponseDto>();
        foreach (var entry in entries)
        {
            dtos.Add(await MapToDto(entry));
        }

        return dtos;
    }

    public async System.Threading.Tasks.Task<TimeEntryResponseDto> UpdateTimeEntryAsync(int entryId, int userId, UpdateTimeEntryDto dto)
    {
        // First, get the entry without user filter to check authorization separately
        var entry = await _context.TimeEntries
            .Include(te => te.Task)
            .FirstOrDefaultAsync(te => te.Id == entryId);

        if (entry == null)
        {
            throw new InvalidOperationException($"Time entry {entryId} not found");
        }

        // Check authorization
        var isOwner = entry.UserId == userId;

        if (!isOwner)
        {
            // Check if user is GM or Admin
            var requestingUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
            var isGMOrAdmin = requestingUser?.Role == UserRole.GM || requestingUser?.Role == UserRole.Admin;

            // Check if user is a project manager of the task's project
            // This allows PMs to edit time entries for tasks on projects they manage
            var isProjectManager = await _context.Projects
                .AnyAsync(p => p.ProjectCode == entry.Task.ProjectId && p.ProjectManagerId == userId && !p.IsArchived);

            if (!isProjectManager && !isGMOrAdmin)
            {
                _logger.LogWarning("User {UserId} attempted to update time entry {EntryId} without permission", userId, entryId);
                throw new UnauthorizedAccessException("You do not have permission to edit this time entry");
            }
        }

        if (entry.Task.IsArchived)
        {
            throw new InvalidOperationException("Cannot update time entries for archived tasks");
        }

        if (entry.Task.Status == TaskStatusEnum.Completed)
        {
            throw new InvalidOperationException("Cannot update time entries for completed tasks");
        }

        // Update task's actual hours
        var task = entry.Task;
        task.ActualHours = task.ActualHours - entry.Hours + dto.Hours;

        entry.Hours = dto.Hours;
        entry.Notes = dto.Notes;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Time entry {EntryId} updated by user {UserId}", entryId, userId);

        return await MapToDto(entry);
    }

    public async System.Threading.Tasks.Task DeleteTimeEntryAsync(int entryId, int userId)
    {
        var entry = await _context.TimeEntries
            .Include(te => te.Task)
            .FirstOrDefaultAsync(te => te.Id == entryId && te.UserId == userId);

        if (entry == null)
        {
            throw new InvalidOperationException($"Time entry {entryId} not found or access denied");
        }

        // Update task's actual hours
        var task = entry.Task;
        task.ActualHours -= entry.Hours;

        _context.TimeEntries.Remove(entry);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Time entry {EntryId} deleted", entryId);
    }

    public async System.Threading.Tasks.Task<List<TimeEntryResponseDto>> GetDailyEntriesAsync(int userId, DateTime date)
    {
        var targetDate = DateTime.SpecifyKind(date.Date, DateTimeKind.Utc);

        var entries = await _context.TimeEntries
            .Include(te => te.Task)
            .Include(te => te.User)
            .Where(te => te.UserId == userId && te.Date.Date == targetDate)
            .OrderBy(te => te.Task.TaskName)
            .ToListAsync();

        var dtos = new List<TimeEntryResponseDto>();
        foreach (var entry in entries)
        {
            dtos.Add(await MapToDto(entry));
        }

        return dtos;
    }

    public async System.Threading.Tasks.Task<decimal> GetDailyTotalHoursAsync(int userId, DateTime date)
    {
        var targetDate = DateTime.SpecifyKind(date.Date, DateTimeKind.Utc);

        return await _context.TimeEntries
            .Where(te => te.UserId == userId && te.Date.Date == targetDate)
            .SumAsync(te => te.Hours);
    }

    // Helper methods

    private async System.Threading.Tasks.Task<TimeEntryResponseDto> MapToDto(TimeEntry entry)
    {
        var task = entry.Task ?? await _context.Tasks.FindAsync(entry.TaskId);
        var user = entry.User ?? await _context.Users.FindAsync(entry.UserId);

        return new TimeEntryResponseDto
        {
            Id = entry.Id,
            TaskId = entry.TaskId,
            TaskName = task?.TaskName ?? "",
            UserId = entry.UserId,
            UserName = user?.DisplayName ?? "",
            Date = entry.Date,
            Hours = entry.Hours,
            Notes = entry.Notes,
            CreatedAt = entry.CreatedAt,
            UpdatedAt = entry.UpdatedAt
        };
    }
}
