using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.Requests;

namespace OvertimeRequest.Api.Services.Interfaces;

/// <summary>
/// Service interface for overtime request operations
/// </summary>
public interface IOvertimeRequestService
{
    // CRUD Operations
    /// <summary>
    /// Creates a new overtime request
    /// </summary>
    Task<OvertimeRequestResponseDto> CreateAsync(CreateOvertimeRequestDto dto);

    /// <summary>
    /// Gets an overtime request by ID
    /// </summary>
    Task<OvertimeRequestResponseDto?> GetByIdAsync(int id);

    /// <summary>
    /// Gets all overtime requests with pagination and filtering
    /// </summary>
    Task<PagedResult<OvertimeRequestResponseDto>> GetAllAsync(PaginationParameters parameters);

    /// <summary>
    /// Updates an existing overtime request (only allowed in Draft/PendingPM status)
    /// </summary>
    Task<OvertimeRequestResponseDto> UpdateAsync(int id, UpdateOvertimeRequestDto dto);

    /// <summary>
    /// Deletes an overtime request (only allowed in Draft or Cancelled status)
    /// </summary>
    Task<bool> DeleteAsync(int id);

    // Query Operations
    /// <summary>
    /// Gets all requests created by a specific user with pagination
    /// </summary>
    Task<PagedResult<OvertimeRequestResponseDto>> GetByRequesterIdAsync(int requesterId, PaginationParameters parameters);

    /// <summary>
    /// Gets all requests pending approval from a specific PM with pagination
    /// </summary>
    Task<PagedResult<OvertimeRequestResponseDto>> GetPendingForPMAsync(int pmId, PaginationParameters parameters);

    /// <summary>
    /// Gets all requests pending approval from a specific GM with pagination
    /// </summary>
    Task<PagedResult<OvertimeRequestResponseDto>> GetPendingForGMAsync(int gmId, PaginationParameters parameters);

    /// <summary>
    /// Gets aggregated statistics for an employee's overtime requests
    /// </summary>
    Task<EmployeeStatisticsResponseDto> GetEmployeeStatisticsAsync(int requesterId);

    /// <summary>
    /// Gets aggregated statistics for a PM's team
    /// </summary>
    Task<PMStatisticsResponseDto> GetPMStatisticsAsync(int pmId);

    /// <summary>
    /// Gets all employee breakdowns for a PM's team
    /// </summary>
    Task<List<EmployeeBreakdown>> GetAllPMEmployeeBreakdownsAsync(int pmId, int? year = null, int? month = null);

    /// <summary>
    /// Gets all project breakdowns for a PM's team
    /// </summary>
    Task<List<ProjectBreakdown>> GetAllPMProjectBreakdownsAsync(int pmId);

    /// <summary>
    /// Gets all requests for a PM (approved/denied history) with pagination
    /// </summary>
    Task<PagedResult<OvertimeRequestResponseDto>> GetPMHistoryAsync(int pmId, PaginationParameters parameters);

    /// <summary>
    /// Gets aggregated statistics for a GM (company-wide)
    /// </summary>
    Task<GMStatisticsResponseDto> GetGMStatisticsAsync(int gmId);

    /// <summary>
    /// Gets all employee breakdowns for a GM (company-wide)
    /// </summary>
    Task<List<EmployeeBreakdown>> GetAllGMEmployeeBreakdownsAsync(int gmId, int? year = null, int? month = null);

    /// <summary>
    /// Gets all project breakdowns for a GM (company-wide)
    /// </summary>
    Task<List<ProjectBreakdown>> GetAllGMProjectBreakdownsAsync(int gmId);

    /// <summary>
    /// Gets all requests for a GM (approved/denied history) with pagination
    /// </summary>
    Task<PagedResult<OvertimeRequestResponseDto>> GetGMHistoryAsync(int gmId, PaginationParameters parameters);

    // Workflow Operations
    /// <summary>
    /// Submits a draft request for approval (PM or GM based on workflow type)
    /// </summary>
    /// <param name="id">The request ID</param>
    /// <param name="bypassPM">If true, submits directly to GM; if false, submits to PM first</param>
    Task<OvertimeRequestResponseDto> SubmitAsync(int id, bool bypassPM = false);

    /// <summary>
    /// PM approves the request
    /// </summary>
    Task<OvertimeRequestResponseDto> ApproveByPMAsync(int id, int pmId, ApprovalDecisionDto dto);

    /// <summary>
    /// PM denies the request
    /// </summary>
    Task<OvertimeRequestResponseDto> DenyByPMAsync(int id, int pmId, ApprovalDecisionDto dto);

    /// <summary>
    /// GM approves the request
    /// </summary>
    Task<OvertimeRequestResponseDto> ApproveByGMAsync(int id, int gmId, ApprovalDecisionDto dto);

    /// <summary>
    /// GM denies the request
    /// </summary>
    Task<OvertimeRequestResponseDto> DenyByGMAsync(int id, int gmId, ApprovalDecisionDto dto);

    /// <summary>
    /// Updates actual hours worked (can be done by PM/GM during or after approval)
    /// </summary>
    Task<OvertimeRequestResponseDto> UpdateActualHoursAsync(int id, UpdateActualHoursDto dto);

    /// <summary>
    /// Cancels a pending request (only allowed in PendingPM or PendingGM status)
    /// </summary>
    Task<OvertimeRequestResponseDto> CancelAsync(int id);

    /// <summary>
    /// Reopens a cancelled request as Draft (resets PM/GM decisions)
    /// </summary>
    Task<OvertimeRequestResponseDto> ReopenAsDraftAsync(int id);
}
