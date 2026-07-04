using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.DTOs.Workload;
using OvertimeRequest.Api.Services.Interfaces;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for employee workload tracking operations
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class WorkloadController : ControllerBase
{
    private readonly IWorkloadService _workloadService;
    private readonly ILogger<WorkloadController> _logger;

    public WorkloadController(IWorkloadService workloadService, ILogger<WorkloadController> logger)
    {
        _workloadService = workloadService;
        _logger = logger;
    }

    /// <summary>
    /// Get workload for a specific user over a given period
    /// </summary>
    /// <param name="userId">The target user's ID</param>
    /// <param name="startDate">Period start date (YYYY-MM-DD)</param>
    /// <param name="endDate">Period end date (YYYY-MM-DD)</param>
    /// <param name="requestingUserId">The ID of the user making the request (from header)</param>
    /// <returns>Workload data including distributed hours and task breakdown</returns>
    /// <remarks>
    /// PM/GM/Admin can view any user's workload.
    /// Regular employees can only view their own workload.
    ///
    /// The workload is calculated by distributing task estimated hours proportionally
    /// across the task duration and summing the overlap with the selected period.
    ///
    /// Status indicators:
    /// - Under capacity: less than 80% utilization (Green)
    /// - Optimal: 80-100% utilization (Blue/Primary)
    /// - Overloaded: greater than 100% utilization (Red/Warning)
    /// </remarks>
    [HttpGet("user/{userId}")]
    [ProducesResponseType(typeof(WorkloadResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<WorkloadResponseDto>> GetUserWorkload(
        int userId,
        [FromQuery] DateTime startDate,
        [FromQuery] DateTime endDate,
        [FromHeader(Name = "X-User-Id")] int requestingUserId)
    {
        try
        {
            var result = await _workloadService.GetUserWorkloadAsync(userId, startDate, endDate, requestingUserId);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(
                "Unauthorized workload access attempt: User {RequestingUserId} tried to access workload for user {UserId}",
                requestingUserId, userId);
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
