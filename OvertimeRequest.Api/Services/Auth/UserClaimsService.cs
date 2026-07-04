using System.Security.Claims;

namespace OvertimeRequest.Api.Services.Auth;

public class UserClaimsService : IUserClaimsService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public UserClaimsService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    private ClaimsPrincipal? User => _httpContextAccessor.HttpContext?.User;

    /// <summary>
    /// Gets the Entra Object ID (OID) claim - unique identifier for the user
    /// Claim type: "http://schemas.microsoft.com/identity/claims/objectidentifier" or "oid"
    /// </summary>
    public string? GetEntraObjectId()
    {
        return User?.FindFirst("http://schemas.microsoft.com/identity/claims/objectidentifier")?.Value
            ?? User?.FindFirst("oid")?.Value;
    }

    /// <summary>
    /// Gets the User Principal Name (UPN) - typically email@domain.com
    /// Claim type: "preferred_username" or "upn"
    /// </summary>
    public string? GetUserPrincipalName()
    {
        return User?.FindFirst("preferred_username")?.Value
            ?? User?.FindFirst("upn")?.Value
            ?? User?.Identity?.Name;
    }

    /// <summary>
    /// Gets the display name from claims
    /// Claim type: "name"
    /// </summary>
    public string? GetDisplayName()
    {
        return User?.FindFirst("name")?.Value;
    }

    /// <summary>
    /// Gets the email address
    /// Claim type: "email"
    /// </summary>
    public string? GetEmail()
    {
        return User?.FindFirst("email")?.Value
            ?? GetUserPrincipalName();
    }

    /// <summary>
    /// Gets all roles assigned to the user
    /// Claim type: "http://schemas.microsoft.com/ws/2008/06/identity/claims/role" or "roles"
    /// </summary>
    public List<string> GetRoles()
    {
        return User?.FindAll(ClaimTypes.Role)
            .Select(c => c.Value)
            .Union(User?.FindAll("roles").Select(c => c.Value) ?? Enumerable.Empty<string>())
            .ToList() ?? new List<string>();
    }
}
