using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Services.Auth;

/// <summary>
/// Service interface for authorization helper methods
/// Centralizes user access and role checking logic
/// </summary>
public interface IAuthorizationHelper
{
    /// <summary>
    /// Gets the authenticated user from JWT claims
    /// </summary>
    /// <returns>The authenticated user or null if not found</returns>
    Task<User?> GetAuthenticatedUserAsync();

    /// <summary>
    /// Gets the authenticated user's ID
    /// </summary>
    /// <returns>The user ID or null if not authenticated</returns>
    Task<int?> GetAuthenticatedUserIdAsync();

    /// <summary>
    /// Checks if the authenticated user can access data for the specified user ID
    /// Returns true if: user is accessing their own data, OR user is Admin
    /// </summary>
    /// <param name="targetUserId">The user ID to check access for</param>
    /// <returns>True if access is allowed</returns>
    Task<bool> CanAccessUserDataAsync(int targetUserId);

    /// <summary>
    /// Checks if the authenticated user has PM role or higher (PM, GM, Admin)
    /// </summary>
    /// <returns>True if user has PM role or higher</returns>
    Task<bool> IsPMOrHigherAsync();

    /// <summary>
    /// Checks if the authenticated user has GM role or higher (GM, Admin)
    /// </summary>
    /// <returns>True if user has GM role or higher</returns>
    Task<bool> IsGMOrHigherAsync();

    /// <summary>
    /// Checks if the authenticated user has Admin role
    /// </summary>
    /// <returns>True if user has Admin role</returns>
    Task<bool> IsAdminAsync();

    /// <summary>
    /// Checks if the authenticated user can access PM data for the specified PM ID
    /// Returns true if: user is the specified PM, or user is GM/Admin
    /// </summary>
    /// <param name="pmId">The PM ID to check access for</param>
    /// <returns>True if access is allowed</returns>
    Task<bool> CanAccessPMDataAsync(int pmId);

    /// <summary>
    /// Checks if the authenticated user can access GM data for the specified GM ID
    /// Returns true if: user is the specified GM, or user is Admin
    /// </summary>
    /// <param name="gmId">The GM ID to check access for</param>
    /// <returns>True if access is allowed</returns>
    Task<bool> CanAccessGMDataAsync(int gmId);

    /// <summary>
    /// Checks if the authenticated user can access company-wide statistics and reports
    /// Returns true if: user has GM/Admin role, OR user has CanAccessStatistics flag
    /// </summary>
    /// <returns>True if access is allowed</returns>
    Task<bool> CanAccessStatisticsAsync();
}
