using OvertimeRequest.Api.DTOs.Workload;

namespace OvertimeRequest.Api.Services.Interfaces;

/// <summary>
/// Service interface for employee workload calculation and tracking
/// </summary>
public interface IWorkloadService
{
    /// <summary>
    /// Calculate workload for a specific user over a given period
    /// </summary>
    /// <param name="userId">The target user's ID</param>
    /// <param name="startDate">Period start date</param>
    /// <param name="endDate">Period end date</param>
    /// <param name="requestingUserId">The user requesting the workload data (for authorization)</param>
    /// <returns>Workload response with distributed hours and task breakdown</returns>
    Task<WorkloadResponseDto> GetUserWorkloadAsync(int userId, DateTime startDate, DateTime endDate, int requestingUserId);
}
