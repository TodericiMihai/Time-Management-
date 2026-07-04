using Microsoft.EntityFrameworkCore;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Services.Auth;

public class UserProvisioningService : IUserProvisioningService
{
    private readonly OvertimeDbContext _context;
    private readonly IUserClaimsService _userClaimsService;
    private readonly ILogger<UserProvisioningService> _logger;

    public UserProvisioningService(
        OvertimeDbContext context,
        IUserClaimsService userClaimsService,
        ILogger<UserProvisioningService> logger)
    {
        _context = context;
        _userClaimsService = userClaimsService;
        _logger = logger;
    }

    /// <summary>
    /// Gets the current user from database or creates if first login
    /// </summary>
    public async Task<User?> GetOrCreateUserAsync()
    {
        var entraObjectId = _userClaimsService.GetEntraObjectId();
        if (string.IsNullOrEmpty(entraObjectId))
        {
            _logger.LogWarning("No Entra Object ID found in user claims");
            return null;
        }

        var upn = _userClaimsService.GetUserPrincipalName();
        var displayName = _userClaimsService.GetDisplayName();
        var email = _userClaimsService.GetEmail();
        var roles = _userClaimsService.GetRoles();

        return await SyncUserFromEntraAsync(entraObjectId, upn!, displayName!, email, roles);
    }

    /// <summary>
    /// Retrieves user by Entra Object ID
    /// </summary>
    public async Task<User?> GetUserByEntraIdAsync(string entraObjectId)
    {
        return await _context.Users
            .FirstOrDefaultAsync(u => u.EntraObjectId == entraObjectId && u.IsActive);
    }

    /// <summary>
    /// Syncs user from Entra ID to local database
    /// Creates user if not exists, updates if changed
    /// Also populates EntraObjectId for users created without it
    /// </summary>
    public async Task<User?> SyncUserFromEntraAsync(
        string entraObjectId,
        string upn,
        string displayName,
        string? email,
        List<string> roles)
    {
        // First, try to find user by EntraObjectId
        var user = await GetUserByEntraIdAsync(entraObjectId);

        // If not found by EntraObjectId, check by UPN (for users created without EntraObjectId)
        if (user == null)
        {
            user = await _context.Users
                .FirstOrDefaultAsync(u => u.UPN == upn && u.IsActive);

            // If found by UPN but EntraObjectId is null, populate it now
            if (user != null && string.IsNullOrEmpty(user.EntraObjectId))
            {
                _logger.LogInformation("Populating EntraObjectId for existing user {UserId} ({UPN})", user.Id, upn);
                user.EntraObjectId = entraObjectId;
            }
        }

        if (user == null)
        {
            // First login - create new user
            _logger.LogInformation("Creating new user for Entra ID {EntraObjectId}", entraObjectId);

            var initialRole = MapEntraRoleToUserRole(roles);
            user = new User
            {
                EntraObjectId = entraObjectId,
                UPN = upn,
                DisplayName = displayName,
                Role = initialRole,
                LastSyncedEntraRole = initialRole,
                IsActive = true
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            _logger.LogInformation("Created user {UserId} for {DisplayName}", user.Id, displayName);
        }
        else
        {
            // Existing user - update if needed
            var needsUpdate = false;

            if (user.UPN != upn)
            {
                user.UPN = upn;
                needsUpdate = true;
            }

            if (user.DisplayName != displayName)
            {
                user.DisplayName = displayName;
                needsUpdate = true;
            }

            // Sync role from Entra: always apply if Entra role changed.
            // If Entra role hasn't changed but DB role differs, it was manually set — preserve it.
            var newEntraRole = MapEntraRoleToUserRole(roles);
            if (newEntraRole != user.LastSyncedEntraRole)
            {
                // Entra role actually changed — apply it (upgrade or downgrade)
                _logger.LogInformation("Entra role changed for user {UserId}: synced {OldEntraRole} -> {NewEntraRole}, DB was {DbRole}",
                    user.Id, user.LastSyncedEntraRole, newEntraRole, user.Role);
                user.Role = newEntraRole;
                user.LastSyncedEntraRole = newEntraRole;
                needsUpdate = true;
            }
            else if (newEntraRole > user.Role)
            {
                // Entra role unchanged but higher than DB (e.g. DB was manually downgraded) — upgrade
                _logger.LogInformation("Upgrading role for user {UserId} from {OldRole} to {NewRole}",
                    user.Id, user.Role, newEntraRole);
                user.Role = newEntraRole;
                needsUpdate = true;
            }

            if (needsUpdate)
            {
                await _context.SaveChangesAsync();
                _logger.LogInformation("Updated user {UserId}", user.Id);
            }
        }

        return user;
    }

    /// <summary>
    /// Maps Entra ID roles to application UserRole enum
    /// Prioritizes highest role if user has multiple
    /// </summary>
    private UserRole MapEntraRoleToUserRole(List<string> entraRoles)
    {
        // Priority order: Admin > GM > PM > User
        if (entraRoles.Contains("Admin", StringComparer.OrdinalIgnoreCase))
            return UserRole.Admin;

        if (entraRoles.Contains("GM", StringComparer.OrdinalIgnoreCase))
            return UserRole.GM;

        if (entraRoles.Contains("PM", StringComparer.OrdinalIgnoreCase))
            return UserRole.PM;

        // Default to User role
        return UserRole.User;
    }
}
