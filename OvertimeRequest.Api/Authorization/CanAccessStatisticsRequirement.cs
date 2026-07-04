using Microsoft.AspNetCore.Authorization;

namespace OvertimeRequest.Api.Authorization;

/// <summary>
/// Authorization requirement for accessing company-wide statistics and reports.
/// Satisfied if the user has GM/Admin role OR has the CanAccessStatistics flag set.
/// </summary>
public class CanAccessStatisticsRequirement : IAuthorizationRequirement { }
