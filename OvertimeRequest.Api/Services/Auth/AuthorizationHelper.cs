using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Services.Auth;

/// <summary>
/// Service implementation for authorization helper methods
/// Centralizes user access and role checking logic to avoid duplication across controllers
/// </summary>
public class AuthorizationHelper : IAuthorizationHelper
{
    private readonly IUserProvisioningService _userProvisioningService;

    public AuthorizationHelper(IUserProvisioningService userProvisioningService)
    {
        _userProvisioningService = userProvisioningService;
    }

    /// <inheritdoc />
    public async Task<User?> GetAuthenticatedUserAsync()
    {
        return await _userProvisioningService.GetOrCreateUserAsync();
    }

    /// <inheritdoc />
    public async Task<int?> GetAuthenticatedUserIdAsync()
    {
        var user = await GetAuthenticatedUserAsync();
        return user?.Id;
    }

    /// <inheritdoc />
    public async Task<bool> CanAccessUserDataAsync(int targetUserId)
    {
        var currentUser = await GetAuthenticatedUserAsync();
        if (currentUser == null) return false;

        // User can access their own data, or Admin can access any data
        return currentUser.Id == targetUserId ||
               currentUser.Role == UserRole.Admin;
    }

    /// <inheritdoc />
    public async Task<bool> IsPMOrHigherAsync()
    {
        var currentUser = await GetAuthenticatedUserAsync();
        if (currentUser == null) return false;

        return currentUser.Role == UserRole.PM ||
               currentUser.Role == UserRole.GM ||
               currentUser.Role == UserRole.Admin;
    }

    /// <inheritdoc />
    public async Task<bool> IsGMOrHigherAsync()
    {
        var currentUser = await GetAuthenticatedUserAsync();
        if (currentUser == null) return false;

        return currentUser.Role == UserRole.GM ||
               currentUser.Role == UserRole.Admin;
    }

    /// <inheritdoc />
    public async Task<bool> IsAdminAsync()
    {
        var currentUser = await GetAuthenticatedUserAsync();
        if (currentUser == null) return false;

        return currentUser.Role == UserRole.Admin;
    }

    /// <inheritdoc />
    public async Task<bool> CanAccessPMDataAsync(int pmId)
    {
        var currentUser = await GetAuthenticatedUserAsync();
        if (currentUser == null) return false;

        // PM can access their own data, GM and Admin can access any PM's data
        return (currentUser.Id == pmId && currentUser.Role == UserRole.PM) ||
               currentUser.Role == UserRole.GM ||
               currentUser.Role == UserRole.Admin;
    }

    /// <inheritdoc />
    public async Task<bool> CanAccessGMDataAsync(int gmId)
    {
        var currentUser = await GetAuthenticatedUserAsync();
        if (currentUser == null) return false;

        // GM can access their own data, Admin can access any GM's data
        return (currentUser.Id == gmId && currentUser.Role == UserRole.GM) ||
               currentUser.Role == UserRole.Admin;
    }

    /// <inheritdoc />
    public async Task<bool> CanAccessStatisticsAsync()
    {
        var currentUser = await GetAuthenticatedUserAsync();
        if (currentUser == null) return false;

        return currentUser.Role == UserRole.GM ||
               currentUser.Role == UserRole.Admin ||
               currentUser.CanAccessStatistics;
    }
}
