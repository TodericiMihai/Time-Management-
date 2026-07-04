namespace OvertimeRequest.Api.Services.Auth;

public interface IUserClaimsService
{
    string? GetEntraObjectId();
    string? GetUserPrincipalName();
    string? GetDisplayName();
    string? GetEmail();
    List<string> GetRoles();
}
