using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.TimeTracking;

namespace OvertimeRequest.Api.Services.Interfaces;

/// <summary>
/// Service interface for time entry management operations
/// </summary>
public interface ITimeEntryService
{
    // Time entry CRUD operations

    /// <summary>
    /// Create or update a time entry (if entry exists for same task and date, it updates)
    /// </summary>
    System.Threading.Tasks.Task<TimeEntryResponseDto> CreateTimeEntryAsync(int userId, CreateTimeEntryDto dto);

    /// <summary>
    /// Get a time entry by ID
    /// </summary>
    System.Threading.Tasks.Task<TimeEntryResponseDto> GetTimeEntryByIdAsync(int entryId, int userId);

    /// <summary>
    /// Get time entries for a task with pagination
    /// </summary>
    System.Threading.Tasks.Task<PagedResult<TimeEntryResponseDto>> GetTaskTimeEntriesAsync(
        int taskId, int userId, int pageNumber, int pageSize);

    /// <summary>
    /// Get user's time entries for a date range
    /// </summary>
    System.Threading.Tasks.Task<List<TimeEntryResponseDto>> GetUserTimeEntriesByDateRangeAsync(
        int userId, DateTime startDate, DateTime endDate);

    /// <summary>
    /// Update a time entry
    /// </summary>
    System.Threading.Tasks.Task<TimeEntryResponseDto> UpdateTimeEntryAsync(int entryId, int userId, UpdateTimeEntryDto dto);

    /// <summary>
    /// Delete a time entry
    /// </summary>
    System.Threading.Tasks.Task DeleteTimeEntryAsync(int entryId, int userId);

    // Daily summary

    /// <summary>
    /// Get all time entries for a user on a specific date
    /// </summary>
    System.Threading.Tasks.Task<List<TimeEntryResponseDto>> GetDailyEntriesAsync(int userId, DateTime date);

    /// <summary>
    /// Get total hours logged by a user on a specific date
    /// </summary>
    System.Threading.Tasks.Task<decimal> GetDailyTotalHoursAsync(int userId, DateTime date);
}
