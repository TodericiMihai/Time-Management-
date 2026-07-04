using OvertimeRequest.Api.DTOs.Users;
using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Services.Interfaces;

public interface IUserService
{
    /// <summary>
    /// Create a new user
    /// </summary>
    Task<UserResponseDto> CreateAsync(CreateUserDto dto);

    /// <summary>
    /// Get user by ID
    /// </summary>
    Task<UserResponseDto?> GetByIdAsync(int id);

    /// <summary>
    /// Get all users
    /// </summary>
    Task<List<UserResponseDto>> GetAllAsync();

    /// <summary>
    /// Update user
    /// </summary>
    Task<UserResponseDto> UpdateAsync(int id, UpdateUserDto dto);

    /// <summary>
    /// Get user by Entra Object ID
    /// </summary>
    Task<UserResponseDto?> GetByEntraObjectIdAsync(string entraObjectId);

    /// <summary>
    /// Check if user exists by Entra Object ID
    /// </summary>
    Task<bool> ExistsByEntraObjectIdAsync(string? entraObjectId);

    /// <summary>
    /// Check if user exists by UPN
    /// </summary>
    Task<bool> ExistsByUPNAsync(string upn);

    /// <summary>
    /// Get all active users with a specific role
    /// </summary>
    Task<List<UserResponseDto>> GetUsersByRoleAsync(UserRole role);
}
