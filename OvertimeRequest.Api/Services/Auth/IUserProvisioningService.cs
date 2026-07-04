using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Services.Auth;

public interface IUserProvisioningService
{
    Task<User?> GetOrCreateUserAsync();
    Task<User?> GetUserByEntraIdAsync(string entraObjectId);
    Task<User?> SyncUserFromEntraAsync(string entraObjectId, string upn, string displayName, string? email, List<string> roles);
}
