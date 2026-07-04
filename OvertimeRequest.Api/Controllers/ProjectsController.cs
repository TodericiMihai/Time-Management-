using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.DTOs.External;
using OvertimeRequest.Api.DTOs.Projects;
using OvertimeRequest.Api.Services.Auth;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Projects;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for project-related endpoints
/// Uses local database for project data
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize] // Require authentication for all endpoints
public class ProjectsController : ControllerBase
{
    private readonly IProjectsService _projectsService;
    private readonly IProjectAssignmentService _projectAssignmentService;
    private readonly IAuthorizationHelper _authorizationHelper;
    private readonly ILogger<ProjectsController> _logger;

    public ProjectsController(
        IProjectsService projectsService,
        IProjectAssignmentService projectAssignmentService,
        IAuthorizationHelper authorizationHelper,
        ILogger<ProjectsController> logger)
    {
        _projectsService = projectsService ?? throw new ArgumentNullException(nameof(projectsService));
        _projectAssignmentService = projectAssignmentService ?? throw new ArgumentNullException(nameof(projectAssignmentService));
        _authorizationHelper = authorizationHelper ?? throw new ArgumentNullException(nameof(authorizationHelper));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    /// <summary>
    /// Gets all active projects
    /// </summary>
    /// <returns>List of active project summaries</returns>
    [HttpGet("active")]
    [ProducesResponseType(typeof(List<ProjectSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetActiveProjects()
    {
        try
        {
            var projects = await _projectsService.GetProjectSummariesAsync(activeOnly: true);
            return Ok(projects);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving active projects");
            return StatusCode(500, new { message = "Error retrieving projects" });
        }
    }

    /// <summary>
    /// Gets all projects (including archived)
    /// </summary>
    /// <returns>List of all project summaries</returns>
    [HttpGet]
    [ProducesResponseType(typeof(List<ProjectSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetAllProjects()
    {
        try
        {
            var projects = await _projectsService.GetProjectSummariesAsync(activeOnly: false);
            return Ok(projects);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all projects");
            return StatusCode(500, new { message = "Error retrieving projects" });
        }
    }

    /// <summary>
    /// Gets a project by its project code
    /// </summary>
    /// <param name="code">Project code</param>
    /// <returns>Project details</returns>
    [HttpGet("{code}")]
    [ProducesResponseType(typeof(ProjectSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetProjectByCode(string code)
    {
        try
        {
            var project = await _projectsService.GetProjectByCodeAsync(code);

            if (project == null)
            {
                return NotFound(new { message = $"Project {code} not found" });
            }

            // Return simplified DTO without metadata fields
            // PM and GM are managed via ReportingLine hierarchy, not from external API
            var summary = new ProjectSummaryDto
            {
                ProjectCode = project.ProjectCode,
                ProjectDescription = project.ProjectDescription
            };

            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving project {ProjectCode}", code);
            return StatusCode(500, new { message = "Error retrieving project" });
        }
    }

    /// <summary>
    /// Searches projects by keyword
    /// </summary>
    /// <param name="q">Search query</param>
    /// <param name="activeOnly">If true, searches only active projects</param>
    /// <returns>Matching projects</returns>
    [HttpGet("search")]
    [ProducesResponseType(typeof(List<ProjectSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> SearchProjects(
        [FromQuery] string q,
        [FromQuery] bool activeOnly = true)
    {
        try
        {
            var projects = await _projectsService.SearchProjectsAsync(q, activeOnly);

            // Return simplified DTOs without metadata fields
            // PM and GM are managed via ReportingLine hierarchy, not from external API
            var summaries = projects.Select(p => new ProjectSummaryDto
            {
                ProjectCode = p.ProjectCode,
                ProjectDescription = p.ProjectDescription
            }).ToList();

            return Ok(summaries);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error searching projects with query '{Query}'", q);
            return StatusCode(500, new { message = "Error searching projects" });
        }
    }

    /// <summary>
    /// Validates if a project code exists and is active
    /// </summary>
    /// <param name="code">Project code to validate</param>
    /// <returns>Validation result</returns>
    [HttpGet("validate/{code}")]
    [ProducesResponseType(typeof(ProjectValidationDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ValidateProject(string code)
    {
        var isValid = await _projectsService.ValidateProjectExistsAsync(code);

        return Ok(new ProjectValidationDto
        {
            ProjectCode = code,
            IsValid = isValid,
            Message = isValid ? "Project is valid" : "Project not found or inactive"
        });
    }

    /// <summary>
    /// Gets projects assigned to the current user through reporting lines
    /// Only returns projects where the user has been assigned via hierarchy
    /// Follows Open/Closed Principle - extends functionality without modifying existing code
    /// </summary>
    /// <param name="userId">The user ID</param>
    /// <returns>List of assigned project summaries</returns>
    [HttpGet("user/{userId}/assigned")]
    [ProducesResponseType(typeof(List<ProjectSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetUserAssignedProjects(int userId)
    {
        try
        {
            var projects = await _projectsService.GetUserAssignedProjectsAsync(userId);
            return Ok(projects);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving assigned projects for user {UserId}", userId);
            return StatusCode(500, new { message = "Error retrieving assigned projects" });
        }
    }

    /// <summary>
    /// Get all projects (admin only - no user filtering)
    /// Used by admins to assign users to any project
    /// </summary>
    [HttpGet("admin/all")]
    [Authorize(Roles = "Admin,GM")]
    [ProducesResponseType(typeof(List<ProjectSummaryDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<ProjectSummaryDto>>> GetAllProjectsForAdmin()
    {
        try
        {
            var projects = await _projectsService.GetProjectSummariesAsync(activeOnly: false);
            return Ok(projects);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all projects for admin");
            return StatusCode(500, "An error occurred while retrieving projects");
        }
    }

    /// <summary>
    /// Gets all projects with full details (GM/Admin only)
    /// Optimized endpoint that returns full ProjectDto in a single call
    /// Replaces the need for N+1 calls when fetching project details
    /// </summary>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of all projects with full details</returns>
    [HttpGet("all/details")]
    [Authorize(Roles = "GM,Admin")]
    [ProducesResponseType(typeof(List<ProjectDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetAllProjectsWithDetails([FromQuery] bool includeArchived = false)
    {
        try
        {
            var projects = await _projectsService.GetAllProjectsWithDetailsAsync(includeArchived);
            return Ok(projects);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving all projects with details");
            return StatusCode(500, new { message = "Error retrieving projects" });
        }
    }

    /// <summary>
    /// Gets projects overview statistics (GM/Admin only)
    /// Returns counts by type, status, and other aggregate metrics
    /// </summary>
    /// <returns>Projects overview statistics</returns>
    [HttpGet("overview")]
    [Authorize(Roles = "GM,Admin")]
    [ProducesResponseType(typeof(ProjectsOverviewDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetProjectsOverview()
    {
        try
        {
            var overview = await _projectsService.GetProjectsOverviewAsync();
            return Ok(overview);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving projects overview");
            return StatusCode(500, new { message = "Error retrieving projects overview" });
        }
    }

    // ============================================
    // CRUD Operations
    // ============================================

    /// <summary>
    /// Gets projects managed by the current user (PM only)
    /// </summary>
    /// <param name="managerId">The manager's user ID</param>
    /// <param name="includeArchived">If true, includes archived projects</param>
    /// <returns>List of projects where the user is the ProjectManager</returns>
    [HttpGet("managed/{managerId}")]
    [Authorize(Roles = "PM,GM,Admin")]
    [ProducesResponseType(typeof(List<ProjectDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetManagedProjects(
        int managerId,
        [FromQuery] bool includeArchived = false)
    {
        try
        {
            var projects = await _projectsService.GetProjectsByManagerAsync(managerId, includeArchived);
            return Ok(projects);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving managed projects for user {ManagerId}", managerId);
            return StatusCode(500, new { message = "Error retrieving managed projects" });
        }
    }

    /// <summary>
    /// Creates a new project (Admin/GM/PM)
    /// PM will automatically be set as the project manager
    /// </summary>
    /// <param name="dto">Project creation data</param>
    /// <returns>Created project</returns>
    [HttpPost]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(typeof(ProjectDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> CreateProject([FromBody] CreateProjectDto dto)
    {
        try
        {
            // Get authenticated user via AuthorizationHelper (resolves from JWT/Entra)
            var currentUser = await _authorizationHelper.GetAuthenticatedUserAsync();
            if (currentUser == null)
            {
                return Unauthorized(new { message = "Could not determine current user" });
            }

            // PM auto-assignment: PM creating a project is automatically the manager
            if (currentUser.Role == DataAccess.Entities.Users.UserRole.PM)
            {
                dto.ProjectManagerId = currentUser.Id;
            }

            var project = await _projectsService.CreateProjectAsync(dto);
            return CreatedAtAction(nameof(GetProjectByCode), new { code = project.ProjectCode }, project);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("already exists"))
        {
            _logger.LogWarning("Attempt to create duplicate project {ProjectCode}", dto.ProjectCode);
            return Conflict(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Invalid operation while creating project {ProjectCode}", dto.ProjectCode);
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating project {ProjectCode}", dto.ProjectCode);
            return StatusCode(500, new { message = "Error creating project" });
        }
    }

    /// <summary>
    /// Updates an existing project (Admin/GM can update any, PM can update only their projects)
    /// </summary>
    /// <param name="code">Project code to update</param>
    /// <param name="dto">Updated project data</param>
    /// <returns>Updated project</returns>
    [HttpPut("{code}")]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(typeof(ProjectDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> UpdateProject(string code, [FromBody] UpdateProjectDto dto)
    {
        try
        {
            // Get authenticated user via AuthorizationHelper (resolves from JWT/Entra)
            var currentUser = await _authorizationHelper.GetAuthenticatedUserAsync();
            if (currentUser == null)
            {
                return Unauthorized(new { message = "Could not determine current user" });
            }

            // PM authorization check - PMs can only update projects they manage
            if (currentUser.Role == DataAccess.Entities.Users.UserRole.PM)
            {
                var existingProject = await _projectsService.GetProjectByCodeAsync(code);
                if (existingProject == null)
                {
                    return NotFound(new { message = $"Project with code '{code}' not found" });
                }

                if (existingProject.ProjectManagerId != currentUser.Id)
                {
                    _logger.LogWarning("PM {UserId} attempted to update project {ProjectCode} they don't manage (Manager: {ManagerId})",
                        currentUser.Id, code, existingProject.ProjectManagerId);
                    return StatusCode(StatusCodes.Status403Forbidden,
                        new { message = "PMs can only update projects they manage" });
                }
            }

            var project = await _projectsService.UpdateProjectAsync(code, dto);
            return Ok(project);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("not found"))
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Invalid operation while updating project {ProjectCode}", code);
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating project {ProjectCode}", code);
            return StatusCode(500, new { message = "Error updating project" });
        }
    }

    /// <summary>
    /// Archives a project (soft delete) - Admin/GM/PM (PM can only archive projects they manage)
    /// </summary>
    /// <param name="code">Project code to archive</param>
    /// <returns>No content on success</returns>
    [HttpDelete("{code}")]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> DeleteProject(string code)
    {
        try
        {
            // Get authenticated user via AuthorizationHelper (resolves from JWT/Entra)
            var currentUser = await _authorizationHelper.GetAuthenticatedUserAsync();
            if (currentUser == null)
            {
                return Unauthorized(new { message = "Could not determine current user" });
            }

            // PM authorization check - PMs can only archive projects they manage
            if (currentUser.Role == DataAccess.Entities.Users.UserRole.PM)
            {
                var existingProject = await _projectsService.GetProjectByCodeAsync(code);
                if (existingProject == null)
                {
                    return NotFound(new { message = $"Project with code '{code}' not found" });
                }

                // Verify PM is the manager of this project
                if (existingProject.ProjectManagerId != currentUser.Id)
                {
                    _logger.LogWarning("PM {UserId} attempted to archive project {ProjectCode} they don't manage (Manager: {ManagerId})",
                        currentUser.Id, code, existingProject.ProjectManagerId);
                    return StatusCode(StatusCodes.Status403Forbidden,
                        new { message = "PMs can only archive projects they manage" });
                }
            }

            await _projectsService.DeleteProjectAsync(code);
            return NoContent();
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("not found"))
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error archiving project {ProjectCode}", code);
            return StatusCode(500, new { message = "Error archiving project" });
        }
    }

    /// <summary>
    /// Restores an archived project - Admin/GM/PM (PM can only restore projects they manage)
    /// </summary>
    /// <param name="code">Project code to restore</param>
    /// <returns>No content on success</returns>
    [HttpPost("{code}/restore")]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> RestoreProject(string code)
    {
        try
        {
            // Get authenticated user via AuthorizationHelper (resolves from JWT/Entra)
            var currentUser = await _authorizationHelper.GetAuthenticatedUserAsync();
            if (currentUser == null)
            {
                return Unauthorized(new { message = "Could not determine current user" });
            }

            // PM authorization check - PMs can only restore projects they manage
            if (currentUser.Role == DataAccess.Entities.Users.UserRole.PM)
            {
                var existingProject = await _projectsService.GetProjectByCodeAsync(code);
                if (existingProject == null)
                {
                    return NotFound(new { message = $"Project with code '{code}' not found" });
                }

                // Verify PM is the manager of this project
                if (existingProject.ProjectManagerId != currentUser.Id)
                {
                    _logger.LogWarning("PM {UserId} attempted to restore project {ProjectCode} they don't manage (Manager: {ManagerId})",
                        currentUser.Id, code, existingProject.ProjectManagerId);
                    return StatusCode(StatusCodes.Status403Forbidden,
                        new { message = "PMs can only restore projects they manage" });
                }
            }

            await _projectsService.RestoreProjectAsync(code);
            return NoContent();
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("not found"))
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error restoring project {ProjectCode}", code);
            return StatusCode(500, new { message = "Error restoring project" });
        }
    }

    /// <summary>
    /// Gets full project details by code (Admin/GM/PM only)
    /// Returns full ProjectDto with manager info, dates, etc.
    /// </summary>
    /// <param name="code">Project code</param>
    /// <returns>Full project details</returns>
    [HttpGet("details/{code}")]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(typeof(ProjectDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetProjectDetails(string code)
    {
        try
        {
            var project = await _projectsService.GetProjectByCodeAsync(code);

            if (project == null)
            {
                return NotFound(new { message = $"Project {code} not found" });
            }

            return Ok(project);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving project details {ProjectCode}", code);
            return StatusCode(500, new { message = "Error retrieving project details" });
        }
    }

    // ============================================
    // Team Management (ProjectAssignment) Endpoints
    // ============================================

    /// <summary>
    /// Gets all team members assigned to a project
    /// </summary>
    /// <param name="code">Project code</param>
    /// <returns>List of team members</returns>
    [HttpGet("{code}/team")]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(typeof(List<ProjectTeamMemberDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetProjectTeam(string code)
    {
        try
        {
            // Verify project exists
            var project = await _projectsService.GetProjectByCodeAsync(code);
            if (project == null)
            {
                return NotFound(new { message = $"Project {code} not found" });
            }

            var team = await _projectAssignmentService.GetProjectTeamAsync(code);
            return Ok(team);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving team for project {ProjectCode}", code);
            return StatusCode(500, new { message = "Error retrieving project team" });
        }
    }

    /// <summary>
    /// Assigns a user to a project
    /// </summary>
    /// <param name="code">Project code</param>
    /// <param name="dto">Assignment details</param>
    /// <returns>Created assignment</returns>
    [HttpPost("{code}/team")]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(typeof(ProjectAssignmentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> AssignUserToProject(string code, [FromBody] CreateProjectAssignmentDto dto)
    {
        try
        {
            // Get the assigning user's ID from claims
            var assignedByUserIdClaim = User.FindFirst("userId")?.Value
                ?? User.FindFirst("sub")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(assignedByUserIdClaim) || !int.TryParse(assignedByUserIdClaim, out var assignedByUserId))
            {
                // Fallback: Try to get from X-User-Id header (for testing)
                var headerValue = Request.Headers["X-User-Id"].FirstOrDefault();
                if (string.IsNullOrEmpty(headerValue) || !int.TryParse(headerValue, out assignedByUserId))
                {
                    return BadRequest(new { message = "Could not determine assigning user" });
                }
            }

            var assignment = await _projectAssignmentService.AssignUserToProjectAsync(code, dto.UserId, assignedByUserId);
            return CreatedAtAction(nameof(GetProjectTeam), new { code }, assignment);
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("not found"))
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("already assigned"))
        {
            return Conflict(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Invalid operation while assigning user to project {ProjectCode}", code);
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error assigning user {UserId} to project {ProjectCode}", dto.UserId, code);
            return StatusCode(500, new { message = "Error assigning user to project" });
        }
    }

    /// <summary>
    /// Removes a user from a project
    /// </summary>
    /// <param name="code">Project code</param>
    /// <param name="userId">User ID to remove</param>
    /// <returns>No content on success</returns>
    [HttpDelete("{code}/team/{userId}")]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> RemoveUserFromProject(string code, int userId)
    {
        try
        {
            await _projectAssignmentService.RemoveUserFromProjectAsync(code, userId);
            return NoContent();
        }
        catch (InvalidOperationException ex) when (ex.Message.Contains("not found") || ex.Message.Contains("No active assignment"))
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error removing user {UserId} from project {ProjectCode}", userId, code);
            return StatusCode(500, new { message = "Error removing user from project" });
        }
    }

    /// <summary>
    /// Gets all project assignments for a user
    /// </summary>
    /// <param name="userId">User ID</param>
    /// <returns>List of project assignments</returns>
    [HttpGet("user/{userId}/assignments")]
    [ProducesResponseType(typeof(List<ProjectAssignmentDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> GetUserAssignments(int userId)
    {
        try
        {
            var assignments = await _projectAssignmentService.GetUserAssignmentsAsync(userId);
            return Ok(assignments);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving assignments for user {UserId}", userId);
            return StatusCode(500, new { message = "Error retrieving user assignments" });
        }
    }
}
