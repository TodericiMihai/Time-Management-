using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Auth;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for time entry management operations
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize] // Require authentication for all endpoints
public class TimeEntriesController : ControllerBase
{
    private readonly ITimeEntryService _timeEntryService;
    private readonly IAuthorizationHelper _authorizationHelper;
    private readonly ILogger<TimeEntriesController> _logger;

    public TimeEntriesController(
        ITimeEntryService timeEntryService,
        IAuthorizationHelper authorizationHelper,
        ILogger<TimeEntriesController> logger)
    {
        _timeEntryService = timeEntryService;
        _authorizationHelper = authorizationHelper;
        _logger = logger;
    }

    /// <summary>
    /// Create a new time entry
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(TimeEntryResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<TimeEntryResponseDto>> CreateTimeEntry([FromBody] CreateTimeEntryDto dto)
    {
        var userId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
        if (userId == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        try
        {
            var result = await _timeEntryService.CreateTimeEntryAsync(userId.Value, dto);
            return CreatedAtAction(nameof(GetTimeEntryById), new { id = result.Id }, result);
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
    /// Get time entry by ID
    /// </summary>
    [HttpGet("{id}")]
    [ProducesResponseType(typeof(TimeEntryResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TimeEntryResponseDto>> GetTimeEntryById(int id)
    {
        var userId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
        if (userId == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        try
        {
            var result = await _timeEntryService.GetTimeEntryByIdAsync(id, userId.Value);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Get time entries for a task
    /// </summary>
    [HttpGet("task/{taskId}")]
    [ProducesResponseType(typeof(PagedResult<TimeEntryResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<PagedResult<TimeEntryResponseDto>>> GetTaskTimeEntries(
        int taskId,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10)
    {
        var userId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
        if (userId == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        try
        {
            var result = await _timeEntryService.GetTaskTimeEntriesAsync(taskId, userId.Value, pageNumber, pageSize);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Get current user's time entries for a date range
    /// </summary>
    [HttpGet("my-entries")]
    [ProducesResponseType(typeof(List<TimeEntryResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<List<TimeEntryResponseDto>>> GetMyTimeEntries(
        [FromQuery] DateTime startDate,
        [FromQuery] DateTime endDate)
    {
        var userId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
        if (userId == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        var result = await _timeEntryService.GetUserTimeEntriesByDateRangeAsync(userId.Value, startDate, endDate);
        return Ok(result);
    }

    /// <summary>
    /// Get current user's time entries for a specific date
    /// </summary>
    [HttpGet("my-entries/daily")]
    [ProducesResponseType(typeof(List<TimeEntryResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<List<TimeEntryResponseDto>>> GetMyDailyEntries([FromQuery] DateTime date)
    {
        var userId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
        if (userId == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        var result = await _timeEntryService.GetDailyEntriesAsync(userId.Value, date);
        return Ok(result);
    }

    /// <summary>
    /// Update a time entry
    /// </summary>
    [HttpPut("{id}")]
    [ProducesResponseType(typeof(TimeEntryResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TimeEntryResponseDto>> UpdateTimeEntry(
        int id,
        [FromBody] UpdateTimeEntryDto dto)
    {
        var userId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
        if (userId == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        try
        {
            var result = await _timeEntryService.UpdateTimeEntryAsync(id, userId.Value, dto);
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
    /// Delete a time entry
    /// </summary>
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteTimeEntry(int id)
    {
        var userId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
        if (userId == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        try
        {
            await _timeEntryService.DeleteTimeEntryAsync(id, userId.Value);
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}
