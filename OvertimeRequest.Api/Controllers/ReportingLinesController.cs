using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.DTOs.Hierarchy;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.Api.Scripts;
using OvertimeRequest.Api.Services.Interfaces;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for reporting line (organizational hierarchy) operations
/// Follows Open/Closed Principle - extended with admin operations without modifying core functionality
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize] // Require authentication for all endpoints
public class ReportingLinesController : ControllerBase
{
    private readonly IReportingLineService _reportingLineService;
    private readonly ILogger<ReportingLinesController> _logger;
    private readonly IServiceProvider _serviceProvider;

    public ReportingLinesController(
        IReportingLineService reportingLineService,
        ILogger<ReportingLinesController> logger,
        IServiceProvider serviceProvider)
    {
        _reportingLineService = reportingLineService;
        _logger = logger;
        _serviceProvider = serviceProvider;
    }

    /// <summary>
    /// Creates a new reporting line
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(ReportingLineResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ReportingLineResponseDto>> Create([FromBody] CreateReportingLineDto dto)
    {
        try
        {
            var result = await _reportingLineService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
        }
        catch (KeyNotFoundException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating reporting line");
            return StatusCode(500, "An error occurred while creating the reporting line");
        }
    }

    /// <summary>
    /// Creates multiple reporting lines in a single operation
    /// </summary>
    [HttpPost("bulk")]
    [ProducesResponseType(typeof(List<ReportingLineResponseDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<List<ReportingLineResponseDto>>> BulkCreate(
        [FromBody] BulkCreateReportingLineDto dto)
    {
        try
        {
            var result = await _reportingLineService.BulkCreateAsync(dto);
            return Created(string.Empty, result);
        }
        catch (KeyNotFoundException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating bulk reporting lines");
            return StatusCode(500, "An error occurred while creating reporting lines");
        }
    }

    /// <summary>
    /// Gets all reporting lines
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(List<ReportingLineResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<ReportingLineResponseDto>>> GetAll()
    {
        try
        {
            var result = await _reportingLineService.GetAllAsync();
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving reporting lines");
            return StatusCode(500, "An error occurred while retrieving reporting lines");
        }
    }

    /// <summary>
    /// Gets a reporting line by ID
    /// </summary>
    [HttpGet("{id}")]
    [ProducesResponseType(typeof(ReportingLineResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReportingLineResponseDto>> GetById(int id)
    {
        try
        {
            var result = await _reportingLineService.GetByIdAsync(id);
            if (result == null)
                return NotFound($"Reporting line with ID {id} not found");

            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving reporting line {Id}", id);
            return StatusCode(500, "An error occurred while retrieving the reporting line");
        }
    }

    /// <summary>
    /// Gets all direct reports for a manager
    /// </summary>
    [HttpGet("manager/{managerId}")]
    [ProducesResponseType(typeof(List<ReportingLineResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<ReportingLineResponseDto>>> GetByManagerId(int managerId)
    {
        try
        {
            var result = await _reportingLineService.GetByManagerIdAsync(managerId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving reporting lines for manager {ManagerId}", managerId);
            return StatusCode(500, "An error occurred while retrieving reporting lines");
        }
    }

    /// <summary>
    /// Gets the reporting line for a specific reporter on a specific project (who they report to)
    /// </summary>
    [HttpGet("reporter/{reporterId}/project/{projectId}")]
    [ProducesResponseType(typeof(ReportingLineResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ReportingLineResponseDto>> GetByReporterId(int reporterId, string projectId)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(projectId))
                return BadRequest("ProjectId is required");

            var result = await _reportingLineService.GetByReporterIdAsync(reporterId, projectId);
            if (result == null)
                return NotFound($"No reporting line found for reporter {reporterId} on project {projectId}");

            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            _logger.LogWarning(ex, "Invalid argument for reporter {ReporterId} project {ProjectId}", reporterId, projectId);
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving reporting line for reporter {ReporterId} project {ProjectId}", reporterId, projectId);
            return StatusCode(500, "An error occurred while retrieving the reporting line");
        }
    }

    /// <summary>
    /// Gets all projects that a user is assigned to via reporting lines
    /// Returns project details including active status, start/end dates for task creation dropdowns
    /// </summary>
    [HttpGet("user/{userId}/projects")]
    [ProducesResponseType(typeof(List<UserProjectDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<ActionResult<List<UserProjectDto>>> GetUserProjects(int userId)
    {
        try
        {
            var result = await _reportingLineService.GetUserProjectsWithDetailsAsync(userId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving projects for user {UserId}", userId);
            return StatusCode(500, "An error occurred while retrieving user projects");
        }
    }

    /// <summary>
    /// Updates an existing reporting line
    /// </summary>
    [HttpPut("{id}")]
    [ProducesResponseType(typeof(ReportingLineResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ReportingLineResponseDto>> Update(int id, [FromBody] UpdateReportingLineDto dto)
    {
        try
        {
            var result = await _reportingLineService.UpdateAsync(id, dto);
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
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating reporting line {Id}", id);
            return StatusCode(500, "An error occurred while updating the reporting line");
        }
    }

    /// <summary>
    /// Deletes a reporting line
    /// </summary>
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Delete(int id)
    {
        try
        {
            var result = await _reportingLineService.DeleteAsync(id);
            if (!result)
                return NotFound($"Reporting line with ID {id} not found");

            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting reporting line {Id}", id);
            return StatusCode(500, "An error occurred while deleting the reporting line");
        }
    }

    /// <summary>
    /// Populates ProjectId in ReportingLine table for existing records
    /// ONE-TIME OPERATION - Only run this once after deployment
    /// Admin endpoint - should be protected with authorization in production
    /// Follows Command pattern - executes a specific administrative task
    /// </summary>
    /// <returns>Success message with statistics</returns>
    [HttpPost("admin/populate-projects")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> PopulateProjectIds()
    {
        try
        {
            _logger.LogInformation("Admin endpoint: Starting ReportingLine ProjectId population");

            await Scripts.PopulateReportingLineProjects.ExecuteAsync(_serviceProvider);

            _logger.LogInformation("Admin endpoint: ReportingLine ProjectId population completed successfully");

            return Ok(new
            {
                success = true,
                message = "ReportingLine ProjectId population completed successfully. Check logs for details."
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Admin endpoint: Error populating ReportingLine ProjectId");
            return StatusCode(500, new
            {
                success = false,
                message = "Error populating ReportingLine ProjectId",
                error = ex.Message
            });
        }
    }
}
