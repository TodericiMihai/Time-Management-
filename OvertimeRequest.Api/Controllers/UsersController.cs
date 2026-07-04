using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.DTOs.Users;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Auth;

namespace OvertimeRequest.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
[Authorize] // Require authentication for all endpoints
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly IUserProvisioningService _userProvisioningService;
    private readonly ILogger<UsersController> _logger;

    public UsersController(
        IUserService userService,
        IUserProvisioningService userProvisioningService,
        ILogger<UsersController> logger)
    {
        _userService = userService;
        _userProvisioningService = userProvisioningService;
        _logger = logger;
    }

    /// <summary>
    /// Get current authenticated user (creates user on first login)
    /// </summary>
    /// <returns>Current user details</returns>
    [HttpGet("me")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<UserResponseDto>> GetCurrentUser()
    {
        var user = await _userProvisioningService.GetOrCreateUserAsync();
        if (user == null)
        {
            return Unauthorized(new { message = "User not found or invalid token" });
        }

        var userDto = new UserResponseDto
        {
            Id = user.Id,
            EntraObjectId = user.EntraObjectId,
            UPN = user.UPN,
            DisplayName = user.DisplayName,
            Role = user.Role.ToString(),
            IsActive = user.IsActive,
            CanAccessStatistics = user.CanAccessStatistics,
            CanFinalApproveOvertime = user.CanFinalApproveOvertime
        };

        return Ok(userDto);
    }

    /// <summary>
    /// Get all active users with GM role (for overtime request GM selection)
    /// </summary>
    [HttpGet("gm-users")]
    [ProducesResponseType(typeof(List<UserResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<UserResponseDto>>> GetGMUsers()
    {
        var gmUsers = await _userService.GetUsersByRoleAsync(DataAccess.Entities.Users.UserRole.GM);
        return Ok(gmUsers);
    }

    /// <summary>
    /// Get all users (Admin/GM/PM - needed for project manager selection)
    /// </summary>
    /// <returns>List of users</returns>
    [HttpGet]
    [Authorize(Roles = "Admin,GM,PM")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<ActionResult<List<UserResponseDto>>> GetAll()
    {
        var users = await _userService.GetAllAsync();
        return Ok(users);
    }

    /// <summary>
    /// Get user by ID
    /// </summary>
    /// <param name="id">User ID</param>
    /// <returns>User details</returns>
    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UserResponseDto>> GetById(int id)
    {
        var user = await _userService.GetByIdAsync(id);

        if (user == null)
        {
            return NotFound(new { message = $"User with ID {id} not found" });
        }

        return Ok(user);
    }

    /// <summary>
    /// Get user by Entra Object ID
    /// </summary>
    /// <param name="entraObjectId">Entra Object ID</param>
    /// <returns>User details</returns>
    [HttpGet("entra/{entraObjectId}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UserResponseDto>> GetByEntraObjectId(string entraObjectId)
    {
        var user = await _userService.GetByEntraObjectIdAsync(entraObjectId);

        if (user == null)
        {
            return NotFound(new { message = $"User with EntraObjectId '{entraObjectId}' not found" });
        }

        return Ok(user);
    }

    /// <summary>
    /// Create a new user (Admin only)
    /// </summary>
    /// <param name="dto">User creation data</param>
    /// <returns>Created user</returns>
    [HttpPost]
    [Authorize(Policy = "RequireAdminRole")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<UserResponseDto>> Create([FromBody] CreateUserDto dto)
    {
        try
        {
            var user = await _userService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = user.Id }, user);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Update an existing user (Admin only)
    /// </summary>
    /// <param name="id">User ID</param>
    /// <param name="dto">User update data</param>
    /// <returns>Updated user</returns>
    [HttpPut("{id}")]
    [Authorize(Policy = "RequireAdminRole")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<UserResponseDto>> Update(int id, [FromBody] UpdateUserDto dto)
    {
        try
        {
            var user = await _userService.UpdateAsync(id, dto);
            return Ok(user);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}
