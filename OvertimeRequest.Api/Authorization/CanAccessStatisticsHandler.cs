using Microsoft.AspNetCore.Authorization;
using OvertimeRequest.Api.Services.Auth;
using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Authorization;

/// <summary>
/// Handles the CanAccessStatisticsRequirement by checking if the user
/// has GM/Admin role or has the CanAccessStatistics flag enabled.
/// </summary>
public class CanAccessStatisticsHandler : AuthorizationHandler<CanAccessStatisticsRequirement>
{
    private readonly IServiceProvider _serviceProvider;

    public CanAccessStatisticsHandler(IServiceProvider serviceProvider)
    {
        _serviceProvider = serviceProvider;
    }

    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        CanAccessStatisticsRequirement requirement)
    {
        using var scope = _serviceProvider.CreateScope();
        var userProvisioningService = scope.ServiceProvider.GetRequiredService<IUserProvisioningService>();

        var user = await userProvisioningService.GetOrCreateUserAsync();
        if (user == null)
        {
            return;
        }

        if (user.Role == UserRole.GM || user.Role == UserRole.Admin || user.CanAccessStatistics)
        {
            context.Succeed(requirement);
        }
    }
}
