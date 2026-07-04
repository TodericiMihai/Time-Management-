using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.Requests;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Auth;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for overtime request operations
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize] // Require authentication for all endpoints
public class OvertimeRequestsController : ControllerBase
{
    private readonly IOvertimeRequestService _requestService;
    private readonly IAuthorizationHelper _authorizationHelper;
    private readonly ILogger<OvertimeRequestsController> _logger;

    public OvertimeRequestsController(
        IOvertimeRequestService requestService,
        IAuthorizationHelper authorizationHelper,
        ILogger<OvertimeRequestsController> logger)
    {
        _requestService = requestService;
        _authorizationHelper = authorizationHelper;
        _logger = logger;
    }

    #region CRUD Endpoints

    /// <summary>
    /// Creates a new overtime request
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> Create([FromBody] CreateOvertimeRequestDto dto)
    {
        try
        {
            var result = await _requestService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
        }
        catch (KeyNotFoundException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating overtime request");
            return StatusCode(500, "An error occurred while creating the request");
        }
    }

    /// <summary>
    /// Gets all overtime requests with pagination and filtering
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<OvertimeRequestResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<OvertimeRequestResponseDto>>> GetAll([FromQuery] PaginationParameters parameters)
    {
        try
        {
            var result = await _requestService.GetAllAsync(parameters);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving overtime requests");
            return StatusCode(500, "An error occurred while retrieving requests");
        }
    }

    /// <summary>
    /// Gets an overtime request by ID
    /// </summary>
    [HttpGet("{id}")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> GetById(int id)
    {
        try
        {
            var result = await _requestService.GetByIdAsync(id);
            if (result == null)
                return NotFound($"Request with ID {id} not found");

            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving overtime request {Id}", id);
            return StatusCode(500, "An error occurred while retrieving the request");
        }
    }

    /// <summary>
    /// Updates an existing overtime request
    /// </summary>
    [HttpPut("{id}")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> Update(int id, [FromBody] UpdateOvertimeRequestDto dto)
    {
        try
        {
            var result = await _requestService.UpdateAsync(id, dto);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating overtime request {Id}", id);
            return StatusCode(500, "An error occurred while updating the request");
        }
    }

    /// <summary>
    /// Deletes an overtime request
    /// </summary>
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> Delete(int id)
    {
        try
        {
            var result = await _requestService.DeleteAsync(id);
            if (!result)
                return NotFound($"Request with ID {id} not found");

            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting overtime request {Id}", id);
            return StatusCode(500, "An error occurred while deleting the request");
        }
    }

    #endregion

    #region Query Endpoints

    /// <summary>
    /// Gets all requests created by a specific user with pagination
    /// Users can only access their own data, admins can access any user's data
    /// </summary>
    [HttpGet("requester/{requesterId}")]
    [ProducesResponseType(typeof(PagedResult<OvertimeRequestResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResult<OvertimeRequestResponseDto>>> GetByRequesterId(int requesterId, [FromQuery] PaginationParameters parameters)
    {
        if (!await _authorizationHelper.CanAccessUserDataAsync(requesterId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You can only access your own overtime requests" });
        }

        try
        {
            var result = await _requestService.GetByRequesterIdAsync(requesterId, parameters);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving requests for requester {RequesterId}", requesterId);
            return StatusCode(500, "An error occurred while retrieving requests");
        }
    }

    /// <summary>
    /// Gets aggregated statistics for an employee's overtime requests
    /// Users can only access their own data, admins can access any user's data
    /// </summary>
    [HttpGet("requester/{requesterId}/statistics")]
    [ProducesResponseType(typeof(EmployeeStatisticsResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EmployeeStatisticsResponseDto>> GetEmployeeStatistics(int requesterId)
    {
        if (!await _authorizationHelper.CanAccessUserDataAsync(requesterId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You can only access your own statistics" });
        }

        try
        {
            var result = await _requestService.GetEmployeeStatisticsAsync(requesterId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving statistics for requester {RequesterId}", requesterId);
            return StatusCode(500, "An error occurred while retrieving statistics");
        }
    }

    /// <summary>
    /// Gets all requests pending approval from a specific PM with pagination
    /// Only the specified PM, GM, or Admin can access this data
    /// </summary>
    [HttpGet("pending-pm/{pmId}")]
    [ProducesResponseType(typeof(PagedResult<OvertimeRequestResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResult<OvertimeRequestResponseDto>>> GetPendingForPM(int pmId, [FromQuery] PaginationParameters parameters)
    {
        if (!await _authorizationHelper.CanAccessPMDataAsync(pmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this PM's data" });
        }

        try
        {
            var result = await _requestService.GetPendingForPMAsync(pmId, parameters);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving pending requests for PM {PMId}", pmId);
            return StatusCode(500, "An error occurred while retrieving requests");
        }
    }

    /// <summary>
    /// Gets aggregated statistics for a PM's team
    /// Only the specified PM, GM, or Admin can access this data
    /// </summary>
    [HttpGet("pm/{pmId}/statistics")]
    [ProducesResponseType(typeof(PMStatisticsResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PMStatisticsResponseDto>> GetPMStatistics(int pmId)
    {
        if (!await _authorizationHelper.CanAccessPMDataAsync(pmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this PM's statistics" });
        }

        try
        {
            var result = await _requestService.GetPMStatisticsAsync(pmId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving statistics for PM {PMId}", pmId);
            return StatusCode(500, "An error occurred while retrieving statistics");
        }
    }

    /// <summary>
    /// Gets all employee breakdowns for a PM's team
    /// Only the specified PM, GM, or Admin can access this data
    /// </summary>
    [HttpGet("pm/{pmId}/employees")]
    [ProducesResponseType(typeof(List<EmployeeBreakdown>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<EmployeeBreakdown>>> GetAllPMEmployeeBreakdowns(
        int pmId,
        [FromQuery] int? year = null,
        [FromQuery] int? month = null)
    {
        if (!await _authorizationHelper.CanAccessPMDataAsync(pmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this PM's employee data" });
        }

        try
        {
            var result = await _requestService.GetAllPMEmployeeBreakdownsAsync(pmId, year, month);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving employee breakdowns for PM {PMId}", pmId);
            return StatusCode(500, "An error occurred while retrieving employee breakdowns");
        }
    }

    /// <summary>
    /// Gets all project breakdowns for a PM's team
    /// Only the specified PM, GM, or Admin can access this data
    /// </summary>
    [HttpGet("pm/{pmId}/projects")]
    [ProducesResponseType(typeof(List<ProjectBreakdown>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<ProjectBreakdown>>> GetAllPMProjectBreakdowns(int pmId)
    {
        if (!await _authorizationHelper.CanAccessPMDataAsync(pmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this PM's project data" });
        }

        try
        {
            var result = await _requestService.GetAllPMProjectBreakdownsAsync(pmId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving project breakdowns for PM {PMId}", pmId);
            return StatusCode(500, "An error occurred while retrieving project breakdowns");
        }
    }

    /// <summary>
    /// Gets all requests for a PM (approved/denied history) with pagination
    /// Only the specified PM, GM, or Admin can access this data
    /// </summary>
    [HttpGet("pm/{pmId}/history")]
    [ProducesResponseType(typeof(PagedResult<OvertimeRequestResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResult<OvertimeRequestResponseDto>>> GetPMHistory(int pmId, [FromQuery] PaginationParameters parameters)
    {
        if (!await _authorizationHelper.CanAccessPMDataAsync(pmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this PM's history" });
        }

        try
        {
            var result = await _requestService.GetPMHistoryAsync(pmId, parameters);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving history for PM {PMId}", pmId);
            return StatusCode(500, "An error occurred while retrieving history");
        }
    }

    /// <summary>
    /// Gets all requests pending approval from a specific GM with pagination
    /// Only the specified GM or Admin can access this data
    /// </summary>
    [HttpGet("pending-gm/{gmId}")]
    [ProducesResponseType(typeof(PagedResult<OvertimeRequestResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResult<OvertimeRequestResponseDto>>> GetPendingForGM(int gmId, [FromQuery] PaginationParameters parameters)
    {
        if (!await _authorizationHelper.CanAccessGMDataAsync(gmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this GM's data" });
        }

        try
        {
            var result = await _requestService.GetPendingForGMAsync(gmId, parameters);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving pending requests for GM {GMId}", gmId);
            return StatusCode(500, "An error occurred while retrieving requests");
        }
    }

    /// <summary>
    /// Gets aggregated statistics for a GM (company-wide)
    /// Only the specified GM or Admin can access this data
    /// </summary>
    [HttpGet("gm/{gmId}/statistics")]
    [ProducesResponseType(typeof(GMStatisticsResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<GMStatisticsResponseDto>> GetGMStatistics(int gmId)
    {
        if (!await _authorizationHelper.CanAccessGMDataAsync(gmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this GM's statistics" });
        }

        try
        {
            var result = await _requestService.GetGMStatisticsAsync(gmId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving statistics for GM {GMId}", gmId);
            return StatusCode(500, "An error occurred while retrieving statistics");
        }
    }

    /// <summary>
    /// Gets all employee breakdowns for a GM (company-wide)
    /// Only the specified GM or Admin can access this data
    /// </summary>
    [HttpGet("gm/{gmId}/employees")]
    [ProducesResponseType(typeof(List<EmployeeBreakdown>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<EmployeeBreakdown>>> GetAllGMEmployeeBreakdowns(
        int gmId,
        [FromQuery] int? year = null,
        [FromQuery] int? month = null)
    {
        if (!await _authorizationHelper.CanAccessGMDataAsync(gmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this GM's employee data" });
        }

        try
        {
            var result = await _requestService.GetAllGMEmployeeBreakdownsAsync(gmId, year, month);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving employee breakdowns for GM {GMId}", gmId);
            return StatusCode(500, "An error occurred while retrieving employee breakdowns");
        }
    }

    /// <summary>
    /// Gets all project breakdowns for a GM (company-wide)
    /// Only the specified GM or Admin can access this data
    /// </summary>
    [HttpGet("gm/{gmId}/projects")]
    [ProducesResponseType(typeof(List<ProjectBreakdown>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<ProjectBreakdown>>> GetAllGMProjectBreakdowns(int gmId)
    {
        if (!await _authorizationHelper.CanAccessGMDataAsync(gmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this GM's project data" });
        }

        try
        {
            var result = await _requestService.GetAllGMProjectBreakdownsAsync(gmId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving project breakdowns for GM {GMId}", gmId);
            return StatusCode(500, "An error occurred while retrieving project breakdowns");
        }
    }

    /// <summary>
    /// Gets all requests for a GM (approved/denied history) with pagination
    /// Only the specified GM or Admin can access this data
    /// </summary>
    [HttpGet("gm/{gmId}/history")]
    [ProducesResponseType(typeof(PagedResult<OvertimeRequestResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<PagedResult<OvertimeRequestResponseDto>>> GetGMHistory(int gmId, [FromQuery] PaginationParameters parameters)
    {
        if (!await _authorizationHelper.CanAccessGMDataAsync(gmId))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this GM's history" });
        }

        try
        {
            var result = await _requestService.GetGMHistoryAsync(gmId, parameters);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving history for GM {GMId}", gmId);
            return StatusCode(500, "An error occurred while retrieving history");
        }
    }

    #endregion

    #region Workflow Endpoints

    /// <summary>
    /// Submits a draft request for approval (PM or GM based on workflow type)
    /// </summary>
    /// <param name="id">The request ID</param>
    /// <param name="bypassPM">If true, submits directly to GM; if false, submits to PM first</param>
    [HttpPost("{id}/submit")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> Submit(
        int id,
        [FromQuery] bool bypassPM = false)
    {
        try
        {
            var result = await _requestService.SubmitAsync(id, bypassPM);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error submitting overtime request {Id}", id);
            return StatusCode(500, "An error occurred while submitting the request");
        }
    }

    /// <summary>
    /// PM approves the request
    /// </summary>
    [HttpPost("{id}/pm-approve")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> ApproveByPM(
        int id,
        [FromQuery] int pmId,
        [FromBody] ApprovalDecisionDto dto)
    {
        try
        {
            var result = await _requestService.ApproveByPMAsync(id, pmId, dto);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error approving overtime request {Id} by PM {PMId}", id, pmId);
            return StatusCode(500, "An error occurred while approving the request");
        }
    }

    /// <summary>
    /// PM denies the request
    /// </summary>
    [HttpPost("{id}/pm-deny")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> DenyByPM(
        int id,
        [FromQuery] int pmId,
        [FromBody] ApprovalDecisionDto dto)
    {
        try
        {
            var result = await _requestService.DenyByPMAsync(id, pmId, dto);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error denying overtime request {Id} by PM {PMId}", id, pmId);
            return StatusCode(500, "An error occurred while denying the request");
        }
    }

    /// <summary>
    /// GM approves the request
    /// </summary>
    [HttpPost("{id}/gm-approve")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> ApproveByGM(
        int id,
        [FromQuery] int gmId,
        [FromBody] ApprovalDecisionDto dto)
    {
        try
        {
            var result = await _requestService.ApproveByGMAsync(id, gmId, dto);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error approving overtime request {Id} by GM {GMId}", id, gmId);
            return StatusCode(500, "An error occurred while approving the request");
        }
    }

    /// <summary>
    /// GM denies the request
    /// </summary>
    [HttpPost("{id}/gm-deny")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> DenyByGM(
        int id,
        [FromQuery] int gmId,
        [FromBody] ApprovalDecisionDto dto)
    {
        try
        {
            var result = await _requestService.DenyByGMAsync(id, gmId, dto);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error denying overtime request {Id} by GM {GMId}", id, gmId);
            return StatusCode(500, "An error occurred while denying the request");
        }
    }

    /// <summary>
    /// Cancels a pending request (PendingPM or PendingGM)
    /// </summary>
    [HttpPost("{id}/cancel")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> Cancel(int id)
    {
        try
        {
            var request = await _requestService.GetByIdAsync(id);
            if (request == null)
                return NotFound($"Request with ID {id} not found");

            var currentUserId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
            var isAdmin = await _authorizationHelper.IsAdminAsync();

            if (request.Requester.Id != currentUserId && !isAdmin)
                return StatusCode(StatusCodes.Status403Forbidden, new { message = "You can only cancel your own requests" });

            var result = await _requestService.CancelAsync(id);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error cancelling overtime request {Id}", id);
            return StatusCode(500, "An error occurred while cancelling the request");
        }
    }

    /// <summary>
    /// Reopens a cancelled request as Draft
    /// </summary>
    [HttpPost("{id}/reopen")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> Reopen(int id)
    {
        try
        {
            var request = await _requestService.GetByIdAsync(id);
            if (request == null)
                return NotFound($"Request with ID {id} not found");

            var currentUserId = await _authorizationHelper.GetAuthenticatedUserIdAsync();
            var isAdmin = await _authorizationHelper.IsAdminAsync();

            if (request.Requester.Id != currentUserId && !isAdmin)
                return StatusCode(StatusCodes.Status403Forbidden, new { message = "You can only reopen your own requests" });

            var result = await _requestService.ReopenAsDraftAsync(id);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error reopening overtime request {Id}", id);
            return StatusCode(500, "An error occurred while reopening the request");
        }
    }

    /// <summary>
    /// Updates actual hours worked
    /// </summary>
    [HttpPut("{id}/actual-hours")]
    [ProducesResponseType(typeof(OvertimeRequestResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OvertimeRequestResponseDto>> UpdateActualHours(
        int id,
        [FromBody] UpdateActualHoursDto dto)
    {
        try
        {
            var result = await _requestService.UpdateActualHoursAsync(id, dto);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating actual hours for overtime request {Id}", id);
            return StatusCode(500, "An error occurred while updating actual hours");
        }
    }

    #endregion
}
