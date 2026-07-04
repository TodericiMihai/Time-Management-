using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.RateLimiting;
using OvertimeRequest.Api.DTOs.Attendance;
using OvertimeRequest.Api.Services.Auth;
using OvertimeRequest.Api.Services.Interfaces;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for tablet attendance — kiosk-style employee sign-in/sign-out.
/// [AllowAnonymous] skips the Azure AD pipeline; [KioskApiKey] still requires
/// a shared secret header so random clients can't hit these endpoints.
/// Rate-limited via the "kiosk" policy (see Program.cs).
/// </summary>
[ApiController]
[Route("api/tablet-attendance")]
[AllowAnonymous]
[KioskApiKey]
[EnableRateLimiting("kiosk")]
public class TabletAttendanceController : ControllerBase
{
    private readonly ITabletAttendanceService _service;
    private readonly ILogger<TabletAttendanceController> _logger;

    public TabletAttendanceController(
        ITabletAttendanceService service,
        ILogger<TabletAttendanceController> logger)
    {
        _service = service;
        _logger = logger;
    }

    /// <summary>
    /// Get all employees with their current sign-in status
    /// </summary>
    [HttpGet("employees")]
    [ProducesResponseType(typeof(List<EmployeeAttendanceStatusDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<EmployeeAttendanceStatusDto>>> GetEmployeeStatuses()
    {
        var result = await _service.GetAllEmployeeStatusesAsync();
        return Ok(result);
    }

    /// <summary>
    /// Sign in an employee (start shift)
    /// </summary>
    [HttpPost("sign-in/{userId}")]
    [ProducesResponseType(typeof(TabletAttendanceDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<TabletAttendanceDto>> SignIn(
        int userId,
        [FromBody] SignInDto? dto = null)
    {
        try
        {
            var result = await _service.SignInAsync(userId, dto ?? new SignInDto());
            return StatusCode(StatusCodes.Status201Created, result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Sign out an employee (end shift)
    /// </summary>
    [HttpPost("sign-out/{attendanceId}")]
    [ProducesResponseType(typeof(TabletAttendanceDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<TabletAttendanceDto>> SignOut(
        int attendanceId,
        [FromBody] SignOutDto dto)
    {
        try
        {
            var result = await _service.SignOutAsync(attendanceId, dto);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Get attendance records for a date range
    /// </summary>
    [HttpGet("records")]
    [ProducesResponseType(typeof(List<TabletAttendanceDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<List<TabletAttendanceDto>>> GetRecords(
        [FromQuery, BindRequired] DateTime from,
        [FromQuery, BindRequired] DateTime to)
    {
        try
        {
            var result = await _service.GetAttendanceRecordsAsync(from, to);
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
}
