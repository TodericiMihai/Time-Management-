using AutoMapper;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.Requests;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Notifications;
using OvertimeRequest.Api.Services.Projects;
using OvertimeRequest.DataAccess;
using OvertimeRequestEntity = OvertimeRequest.DataAccess.Entities.Requests.OvertimeRequest;
using RequestStatus = OvertimeRequest.DataAccess.Entities.Requests.RequestStatus;
using ManagerRole = OvertimeRequest.DataAccess.Entities.Users.ManagerRole;
using static OvertimeRequest.Api.Common.Constants;

namespace OvertimeRequest.Api.Services.Implementations;

/// <summary>
/// Service implementation for overtime request operations
/// </summary>
public class OvertimeRequestService : IOvertimeRequestService
{
    private const string PMRoleLabel = "PM";
    private const string GMRoleLabel = "GM";

    private readonly OvertimeDbContext _context;
    private readonly IMapper _mapper;
    private readonly IProjectsService _projectsService;
    private readonly ITeamsNotificationService _teamsNotify;
    private readonly ILogger<OvertimeRequestService> _logger;

    public OvertimeRequestService(
        OvertimeDbContext context,
        IMapper mapper,
        IProjectsService projectsService,
        ITeamsNotificationService teamsNotify,
        ILogger<OvertimeRequestService> logger)
    {
        _context = context;
        _mapper = mapper;
        _projectsService = projectsService;
        _teamsNotify = teamsNotify;
        _logger = logger;
    }

    private async Task DispatchRequesterStatusNotificationAsync(
        OvertimeRequestEntity request,
        OvertimeRequestOutcome outcome,
        string? decisionReason,
        int? deciderId)
    {
        try
        {
            var requester = await _context.Users.FindAsync(request.RequesterId);
            if (requester == null || string.IsNullOrWhiteSpace(requester.UPN))
            {
                _logger.LogWarning(
                    "Cannot send Teams status notification for request {Id} — requester {RequesterId} missing or has no UPN",
                    request.Id, request.RequesterId);
                return;
            }

            string? deciderName = null;
            if (deciderId.HasValue)
            {
                var decider = await _context.Users.FindAsync(deciderId.Value);
                deciderName = !string.IsNullOrWhiteSpace(decider?.DisplayName)
                    ? decider.DisplayName
                    : decider?.UPN;
            }

            var requesterName = !string.IsNullOrWhiteSpace(requester.DisplayName)
                ? requester.DisplayName
                : requester.UPN;

            _logger.LogInformation(
                "Dispatching Teams requester status notification to {UPN} for request {Id} ({Outcome})",
                requester.UPN, request.Id, outcome);

            _ = _teamsNotify.NotifyRequesterStatusAsync(requester.UPN,
                new OvertimeRequestStatusNotification(
                    RequestId: request.Id,
                    RequesterName: requesterName,
                    ProjectId: request.ProjectId,
                    ProjectName: request.ProjectName,
                    EstimatedHours: request.EstimatedHours,
                    ActualHours: request.ActualHours,
                    Reason: decisionReason,
                    ApproverName: deciderName,
                    Outcome: outcome));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error preparing Teams requester status notification for request {Id}", request.Id);
        }
    }

    private async Task DispatchOvertimeRequestNotificationAsync(
        OvertimeRequestEntity request,
        int? approverId,
        string approverRole)
    {
        if (approverId == null) return;

        try
        {
            var approver = await _context.Users.FindAsync(approverId.Value);
            if (approver == null || string.IsNullOrWhiteSpace(approver.UPN))
            {
                _logger.LogWarning(
                    "Cannot send Teams overtime notification for request {Id} — {Role} {ApproverId} missing or has no UPN",
                    request.Id, approverRole, approverId);
                return;
            }

            var requester = await _context.Users.FindAsync(request.RequesterId);
            var requesterName = !string.IsNullOrWhiteSpace(requester?.DisplayName)
                ? requester.DisplayName
                : requester?.UPN ?? "Un angajat";
            var approverName = !string.IsNullOrWhiteSpace(approver.DisplayName)
                ? approver.DisplayName
                : approver.UPN;

            _logger.LogInformation(
                "Dispatching Teams overtime notification to {UPN} for request {Id} ({Role})",
                approver.UPN, request.Id, approverRole);

            _ = _teamsNotify.NotifyOvertimeRequestAsync(approver.UPN,
                new OvertimeRequestNotification(
                    RequestId: request.Id,
                    RequesterName: requesterName,
                    ProjectId: request.ProjectId,
                    ProjectName: request.ProjectName,
                    EstimatedHours: request.EstimatedHours,
                    RequestedAt: request.RequestedAt,
                    Reason: request.UserReason,
                    ApproverName: approverName,
                    ApproverRole: approverRole));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error preparing Teams overtime notification for request {Id}", request.Id);
        }
    }

    #region CRUD Operations

    public async Task<OvertimeRequestResponseDto> CreateAsync(CreateOvertimeRequestDto dto)
    {
        // Validate requester exists
        var requester = await _context.Users.FindAsync(dto.RequesterId);
        if (requester == null)
            throw new KeyNotFoundException($"Requester with ID {dto.RequesterId} not found");

        // Validate and fetch project from external Projects API
        var project = await _projectsService.GetProjectByCodeAsync(dto.ProjectId);
        if (project == null)
        {
            _logger.LogWarning("Project {ProjectCode} not found", dto.ProjectId);
            throw new KeyNotFoundException($"Project {dto.ProjectId} not found");
        }

        if (!project.IsActive)
        {
            _logger.LogWarning("Project {ProjectCode} is not active", dto.ProjectId);
            throw new InvalidOperationException($"Project {dto.ProjectId} is not active");
        }

        // Create new request
        var request = _mapper.Map<OvertimeRequestEntity>(dto);

        // Auto-fill ProjectName from external API
        request.ProjectName = project.ProjectDescription;

        request.Status = RequestStatus.Draft;
        request.RequestedAt = DateTime.UtcNow;
        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version = 1;

        _logger.LogInformation("Creating overtime request for project {ProjectCode} ({ProjectName})",
            request.ProjectId, request.ProjectName);

        // Assign PM and GM based on reporting lines
        await AssignApproversAsync(request, dto.RequesterId);

        _context.OvertimeRequests.Add(request);
        await _context.SaveChangesAsync();

        return await GetByIdAsync(request.Id)
            ?? throw new InvalidOperationException("Failed to retrieve created request");
    }

    public async Task<OvertimeRequestResponseDto?> GetByIdAsync(int id)
    {
        var request = await _context.OvertimeRequests
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (request == null)
            return null;

        return _mapper.Map<OvertimeRequestResponseDto>(request);
    }

    public async Task<PagedResult<OvertimeRequestResponseDto>> GetAllAsync(PaginationParameters parameters)
    {
        var query = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .AsQueryable();

        // Apply filtering
        query = ApplyFilters(query, parameters);

        // Get total count before pagination
        var totalCount = await query.CountAsync();

        // Apply sorting
        query = ApplySorting(query, parameters);

        // Apply pagination
        var requests = await query
            .Skip((parameters.Page - 1) * parameters.PageSize)
            .Take(parameters.PageSize)
            .ToListAsync();

        var dtos = _mapper.Map<List<OvertimeRequestResponseDto>>(requests);
        return new PagedResult<OvertimeRequestResponseDto>(dtos, parameters.Page, parameters.PageSize, totalCount);
    }

    public async Task<OvertimeRequestResponseDto> UpdateAsync(int id, UpdateOvertimeRequestDto dto)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Only allow updates in Draft or PendingPM status
        if (request.Status != RequestStatus.Draft && request.Status != RequestStatus.PendingPM)
            throw new InvalidOperationException($"Cannot update request in {request.Status} status");

        // Update fields if provided
        if (!string.IsNullOrEmpty(dto.UserReason))
            request.UserReason = dto.UserReason;

        if (dto.EstimatedHours.HasValue)
            request.EstimatedHours = dto.EstimatedHours.Value;

        if (dto.ActualHours.HasValue)
            request.ActualHours = dto.ActualHours.Value;

        // Update GM if provided
        if (dto.GMId.HasValue)
        {
            var gmUser = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == dto.GMId.Value && u.IsActive);

            if (gmUser == null)
                throw new KeyNotFoundException(
                    $"GM with ID {dto.GMId.Value} not found or is inactive.");

            if (gmUser.Role != OvertimeRequest.DataAccess.Entities.Users.UserRole.GM)
                throw new InvalidOperationException(
                    $"User {gmUser.DisplayName} does not have the GM role.");

            request.GMId = dto.GMId.Value;
        }

        // Handle workflow type change (PM bypass)
        if (dto.BypassPM.HasValue)
        {
            if (dto.BypassPM.Value)
            {
                // Direct-to-GM: clear PM
                request.PMId = null;
            }
            else
            {
                // Standard workflow: re-resolve PM from project
                var project = await _context.Projects
                    .AsNoTracking()
                    .FirstOrDefaultAsync(p => p.ProjectCode == request.ProjectId);

                if (project?.ProjectManagerId != null)
                {
                    request.PMId = project.ProjectManagerId;
                }
            }
        }

        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve updated request");
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            return false;

        // Only allow deletion in Draft or Cancelled status
        if (request.Status != RequestStatus.Draft && request.Status != RequestStatus.Cancelled)
            throw new InvalidOperationException($"Cannot delete request in {request.Status} status");

        _context.OvertimeRequests.Remove(request);
        await _context.SaveChangesAsync();

        return true;
    }

    #endregion

    #region Query Operations

    public async Task<PagedResult<OvertimeRequestResponseDto>> GetByRequesterIdAsync(int requesterId, PaginationParameters parameters)
    {
        var query = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .Where(r => r.RequesterId == requesterId);

        // Apply filtering
        query = ApplyFilters(query, parameters);

        // Get total count before pagination
        var totalCount = await query.CountAsync();

        // Apply sorting
        query = ApplySorting(query, parameters);

        // Apply pagination
        var requests = await query
            .Skip((parameters.Page - 1) * parameters.PageSize)
            .Take(parameters.PageSize)
            .ToListAsync();

        var dtos = _mapper.Map<List<OvertimeRequestResponseDto>>(requests);
        return new PagedResult<OvertimeRequestResponseDto>(dtos, parameters.Page, parameters.PageSize, totalCount);
    }

    public async Task<PagedResult<OvertimeRequestResponseDto>> GetPendingForPMAsync(int pmId, PaginationParameters parameters)
    {
        var query = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .Where(r => r.PMId == pmId && r.Status == RequestStatus.PendingPM);

        // Apply filtering
        query = ApplyFilters(query, parameters);

        // Get total count before pagination
        var totalCount = await query.CountAsync();

        // Apply sorting (default to oldest first for pending items)
        query = ApplySorting(query, parameters, defaultSortBy: "RequestedAt", defaultSortOrder: "asc");

        // Apply pagination
        var requests = await query
            .Skip((parameters.Page - 1) * parameters.PageSize)
            .Take(parameters.PageSize)
            .ToListAsync();

        var dtos = _mapper.Map<List<OvertimeRequestResponseDto>>(requests);
        return new PagedResult<OvertimeRequestResponseDto>(dtos, parameters.Page, parameters.PageSize, totalCount);
    }

    public async Task<PagedResult<OvertimeRequestResponseDto>> GetPendingForGMAsync(int gmId, PaginationParameters parameters)
    {
        var query = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .Where(r => r.GMId == gmId && r.Status == RequestStatus.PendingGM);

        // Apply filtering
        query = ApplyFilters(query, parameters);

        // Get total count before pagination
        var totalCount = await query.CountAsync();

        // Apply sorting (default to PM decision time for GM pending items)
        query = ApplySorting(query, parameters, defaultSortBy: "PMDecisionAt", defaultSortOrder: "asc");

        // Apply pagination
        var requests = await query
            .Skip((parameters.Page - 1) * parameters.PageSize)
            .Take(parameters.PageSize)
            .ToListAsync();

        var dtos = _mapper.Map<List<OvertimeRequestResponseDto>>(requests);
        return new PagedResult<OvertimeRequestResponseDto>(dtos, parameters.Page, parameters.PageSize, totalCount);
    }

    public async Task<EmployeeStatisticsResponseDto> GetEmployeeStatisticsAsync(int requesterId)
    {
        var query = _context.OvertimeRequests
            .Where(r => r.RequesterId == requesterId);

        var statistics = new EmployeeStatisticsResponseDto
        {
            TotalRequests = await query.CountAsync(),
            Approved = await query.CountAsync(r => r.Status == RequestStatus.ApprovedGM),
            Pending = await query.CountAsync(r =>
                r.Status == RequestStatus.PendingPM ||
                r.Status == RequestStatus.PendingGM ||
                r.Status == RequestStatus.ApprovedPM),
            Denied = await query.CountAsync(r =>
                r.Status == RequestStatus.DeniedPM ||
                r.Status == RequestStatus.DeniedGM),
            Drafts = await query.CountAsync(r => r.Status == RequestStatus.Draft),
            TotalEstimatedHours = await query
                .Where(r => r.Status == RequestStatus.ApprovedGM)
                .SumAsync(r => r.EstimatedHours),
            TotalActualHours = await query
                .Where(r => r.Status == RequestStatus.ApprovedGM && r.ActualHours != null)
                .SumAsync(r => r.ActualHours!.Value)
        };

        return statistics;
    }

    public async Task<PMStatisticsResponseDto> GetPMStatisticsAsync(int pmId)
    {
        // Get all team members reporting to this PM across ALL PROJECTS
        // A PM may manage different team members on different projects
        // Uses composite index (ManagerId, ProjectId) for optimal performance
        var teamMembers = await _context.ReportingLines
            .Where(rl => rl.ManagerId == pmId && rl.ManagerRole == OvertimeRequest.DataAccess.Entities.Users.ManagerRole.PM)
            .Select(rl => rl.ReporterId)
            .Distinct()
            .ToListAsync();

        var totalTeamMembers = teamMembers.Count;

        // Get all requests for team members across all projects this PM manages
        var teamRequests = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Where(r => teamMembers.Contains(r.RequesterId));

        // Get pending approvals count
        var pendingApprovals = await teamRequests
            .CountAsync(r => r.Status == RequestStatus.PendingPM && r.PMId == pmId);

        // Get this month's approved hours
        var startOfMonth = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var thisMonthTotalHours = await teamRequests
            .Where(r => r.Status == RequestStatus.ApprovedGM &&
                       r.GMDecisionAt >= startOfMonth)
            .SumAsync(r => r.ActualHours ?? r.EstimatedHours);

        // Get active projects count for this PM's team
        var activeProjects = await teamRequests
            .Select(r => r.ProjectId)
            .Distinct()
            .CountAsync();

        // Get employee breakdown (top 5 by total hours)
        var employeeBreakdowns = await teamRequests
            .GroupBy(r => new { r.RequesterId, r.Requester.DisplayName })
            .Select(g => new EmployeeBreakdown
            {
                EmployeeId = g.Key.RequesterId,
                EmployeeName = g.Key.DisplayName,
                PendingCount = g.Count(r => r.Status == RequestStatus.PendingPM && r.PMId == pmId),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                TotalEstimatedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.EstimatedHours),
                TotalApprovedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.ActualHours ?? r.EstimatedHours)
            })
            .OrderByDescending(e => e.TotalHours)
            .Take(Statistics.TopItemsCount)
            .ToListAsync();

        // Get project breakdown (top items by total hours)
        var projectBreakdowns = await teamRequests
            .GroupBy(r => new { r.ProjectId, r.ProjectName })
            .Select(g => new ProjectBreakdown
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                RequestCount = g.Count(),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM)
            })
            .OrderByDescending(p => p.TotalHours)
            .Take(Statistics.TopItemsCount)
            .ToListAsync();

        return new PMStatisticsResponseDto
        {
            TotalTeamMembers = totalTeamMembers,
            PendingApprovals = pendingApprovals,
            ThisMonthTotalHours = thisMonthTotalHours,
            ActiveProjects = activeProjects,
            EmployeeBreakdowns = employeeBreakdowns,
            ProjectBreakdowns = projectBreakdowns
        };
    }

    public async Task<List<EmployeeBreakdown>> GetAllPMEmployeeBreakdownsAsync(int pmId, int? year = null, int? month = null)
    {
        // Get all team members reporting to this PM across ALL PROJECTS
        // Uses composite index (ManagerId, ProjectId) for optimal performance
        var teamMembers = await _context.ReportingLines
            .Where(rl => rl.ManagerId == pmId && rl.ManagerRole == OvertimeRequest.DataAccess.Entities.Users.ManagerRole.PM)
            .Select(rl => rl.ReporterId)
            .Distinct()
            .ToListAsync();

        // Get all requests for team members across all projects
        var teamRequests = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Where(r => teamMembers.Contains(r.RequesterId));

        // Apply month/year filter if provided (filter by approval date)
        if (year.HasValue && month.HasValue)
        {
            var startDate = new DateTime(year.Value, month.Value, 1, 0, 0, 0, DateTimeKind.Utc);
            var endDate = startDate.AddMonths(1);

            teamRequests = teamRequests.Where(r =>
                r.Status == RequestStatus.ApprovedGM &&
                r.GMDecisionAt >= startDate &&
                r.GMDecisionAt < endDate);
        }

        // Get ALL employee breakdowns (not just top 5)
        var employeeBreakdowns = await teamRequests
            .GroupBy(r => new { r.RequesterId, r.Requester.DisplayName })
            .Select(g => new EmployeeBreakdown
            {
                EmployeeId = g.Key.RequesterId,
                EmployeeName = g.Key.DisplayName,
                PendingCount = g.Count(r => r.Status == RequestStatus.PendingPM && r.PMId == pmId),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                TotalEstimatedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.EstimatedHours),
                TotalApprovedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.ActualHours ?? r.EstimatedHours)
            })
            .OrderByDescending(e => e.TotalApprovedHours)
            .ToListAsync();

        return employeeBreakdowns;
    }

    public async Task<List<ProjectBreakdown>> GetAllPMProjectBreakdownsAsync(int pmId)
    {
        // Get all team members reporting to this PM across ALL PROJECTS
        // Uses composite index (ManagerId, ProjectId) for optimal performance
        var teamMembers = await _context.ReportingLines
            .Where(rl => rl.ManagerId == pmId && rl.ManagerRole == OvertimeRequest.DataAccess.Entities.Users.ManagerRole.PM)
            .Select(rl => rl.ReporterId)
            .Distinct()
            .ToListAsync();

        // Get all requests for team members across all projects
        var teamRequests = _context.OvertimeRequests
            .Where(r => teamMembers.Contains(r.RequesterId));

        // Get ALL project breakdowns (not just top 5)
        var projectBreakdowns = await teamRequests
            .GroupBy(r => new { r.ProjectId, r.ProjectName })
            .Select(g => new ProjectBreakdown
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                RequestCount = g.Count(),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM)
            })
            .OrderByDescending(p => p.TotalHours)
            .ToListAsync();

        return projectBreakdowns;
    }

    public async Task<PagedResult<OvertimeRequestResponseDto>> GetPMHistoryAsync(int pmId, PaginationParameters parameters)
    {
        // Get all requests where this PM made a decision (approved or denied)
        var query = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .Where(r => r.PMId == pmId &&
                       (r.Status == RequestStatus.ApprovedPM ||
                        r.Status == RequestStatus.DeniedPM ||
                        r.Status == RequestStatus.PendingGM ||
                        r.Status == RequestStatus.ApprovedGM ||
                        r.Status == RequestStatus.DeniedGM));

        // Apply filtering
        query = ApplyFilters(query, parameters);

        // Get total count before pagination
        var totalCount = await query.CountAsync();

        // Apply sorting (default to PM decision time)
        query = ApplySorting(query, parameters, defaultSortBy: "PMDecisionAt", defaultSortOrder: "desc");

        // Apply pagination
        var requests = await query
            .Skip((parameters.Page - 1) * parameters.PageSize)
            .Take(parameters.PageSize)
            .ToListAsync();

        var dtos = _mapper.Map<List<OvertimeRequestResponseDto>>(requests);
        return new PagedResult<OvertimeRequestResponseDto>(dtos, parameters.Page, parameters.PageSize, totalCount);
    }

    public async Task<GMStatisticsResponseDto> GetGMStatisticsAsync(int gmId)
    {
        // Get all active employees (users with role "User")
        var totalEmployees = await _context.Users
            .Where(u => u.Role == OvertimeRequest.DataAccess.Entities.Users.UserRole.User && u.IsActive)
            .CountAsync();

        // Get all overtime requests
        var allRequests = _context.OvertimeRequests
            .Include(r => r.Requester);

        // Get pending GM approvals
        var pendingApprovals = await allRequests
            .CountAsync(r => r.Status == RequestStatus.PendingGM && r.GMId == gmId);

        // Get this month's approved hours (company-wide)
        var startOfMonth = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var thisMonthTotalHours = await allRequests
            .Where(r => r.Status == RequestStatus.ApprovedGM &&
                       r.GMDecisionAt >= startOfMonth)
            .SumAsync(r => r.ActualHours ?? r.EstimatedHours);

        // Get active projects count (distinct project IDs from requests)
        var activeProjects = await allRequests
            .Select(r => r.ProjectId)
            .Distinct()
            .CountAsync();

        // Get employee breakdown (top 5 by total hours - company-wide)
        var employeeBreakdowns = await allRequests
            .GroupBy(r => new { r.RequesterId, r.Requester.DisplayName })
            .Select(g => new EmployeeBreakdown
            {
                EmployeeId = g.Key.RequesterId,
                EmployeeName = g.Key.DisplayName,
                PendingCount = g.Count(r => r.Status == RequestStatus.PendingPM || r.Status == RequestStatus.PendingGM),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                TotalEstimatedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.EstimatedHours),
                TotalApprovedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.ActualHours ?? r.EstimatedHours)
            })
            .OrderByDescending(e => e.TotalHours)
            .Take(Statistics.TopItemsCount)
            .ToListAsync();

        // Get project breakdown (top items by total hours)
        var projectBreakdowns = await allRequests
            .GroupBy(r => new { r.ProjectId, r.ProjectName })
            .Select(g => new ProjectBreakdown
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                RequestCount = g.Count(),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM)
            })
            .OrderByDescending(p => p.TotalHours)
            .Take(Statistics.TopItemsCount)
            .ToListAsync();

        return new GMStatisticsResponseDto
        {
            TotalEmployees = totalEmployees,
            PendingApprovals = pendingApprovals,
            ThisMonthTotalHours = thisMonthTotalHours,
            ActiveProjects = activeProjects,
            EmployeeBreakdowns = employeeBreakdowns,
            ProjectBreakdowns = projectBreakdowns
        };
    }

    public async Task<List<EmployeeBreakdown>> GetAllGMEmployeeBreakdownsAsync(int gmId, int? year = null, int? month = null)
    {
        // Get all overtime requests (company-wide)
        var query = _context.OvertimeRequests
            .Include(r => r.Requester)
            .AsQueryable();

        // Apply month/year filter if provided (filter by approval date)
        if (year.HasValue && month.HasValue)
        {
            var startDate = new DateTime(year.Value, month.Value, 1, 0, 0, 0, DateTimeKind.Utc);
            var endDate = startDate.AddMonths(1);

            query = query.Where(r =>
                r.Status == RequestStatus.ApprovedGM &&
                r.GMDecisionAt >= startDate &&
                r.GMDecisionAt < endDate);
        }

        // Get ALL employee breakdowns (not just top 5)
        var employeeBreakdowns = await query
            .GroupBy(r => new { r.RequesterId, r.Requester.DisplayName })
            .Select(g => new EmployeeBreakdown
            {
                EmployeeId = g.Key.RequesterId,
                EmployeeName = g.Key.DisplayName,
                PendingCount = g.Count(r => r.Status == RequestStatus.PendingPM || r.Status == RequestStatus.PendingGM),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                TotalEstimatedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.EstimatedHours),
                TotalApprovedHours = g.Where(r => r.Status == RequestStatus.ApprovedGM)
                    .Sum(r => r.ActualHours ?? r.EstimatedHours)
            })
            .OrderByDescending(e => e.TotalApprovedHours)
            .ToListAsync();

        return employeeBreakdowns;
    }

    public async Task<List<ProjectBreakdown>> GetAllGMProjectBreakdownsAsync(int gmId)
    {
        // Get all overtime requests (company-wide)
        var allRequests = _context.OvertimeRequests;

        // Get ALL project breakdowns (not just top 5)
        var projectBreakdowns = await allRequests
            .GroupBy(r => new { r.ProjectId, r.ProjectName })
            .Select(g => new ProjectBreakdown
            {
                ProjectId = g.Key.ProjectId,
                ProjectName = g.Key.ProjectName,
                RequestCount = g.Count(),
                TotalHours = g.Sum(r => r.ActualHours ?? r.EstimatedHours),
                ApprovedCount = g.Count(r => r.Status == RequestStatus.ApprovedGM)
            })
            .OrderByDescending(p => p.TotalHours)
            .ToListAsync();

        return projectBreakdowns;
    }

    public async Task<PagedResult<OvertimeRequestResponseDto>> GetGMHistoryAsync(int gmId, PaginationParameters parameters)
    {
        // Get all requests where this GM made a decision (approved or denied)
        var query = _context.OvertimeRequests
            .Include(r => r.Requester)
            .Include(r => r.PM)
            .Include(r => r.GM)
            .Where(r => r.GMId == gmId &&
                       (r.Status == RequestStatus.ApprovedGM ||
                        r.Status == RequestStatus.DeniedGM));

        // Apply filtering
        query = ApplyFilters(query, parameters);

        // Get total count before pagination
        var totalCount = await query.CountAsync();

        // Apply sorting (default to GM decision time)
        query = ApplySorting(query, parameters, defaultSortBy: "GMDecisionAt", defaultSortOrder: "desc");

        // Apply pagination
        var requests = await query
            .Skip((parameters.Page - 1) * parameters.PageSize)
            .Take(parameters.PageSize)
            .ToListAsync();

        var dtos = _mapper.Map<List<OvertimeRequestResponseDto>>(requests);
        return new PagedResult<OvertimeRequestResponseDto>(dtos, parameters.Page, parameters.PageSize, totalCount);
    }

    #endregion

    #region Workflow Operations

    public async Task<OvertimeRequestResponseDto> SubmitAsync(int id, bool bypassPM = false)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Only allow submission from Draft status
        if (request.Status != RequestStatus.Draft)
            throw new InvalidOperationException($"Cannot submit request in {request.Status} status");

        if (bypassPM)
        {
            // Direct-to-GM workflow: Skip PM approval and go straight to GM
            if (request.GMId == null)
                throw new InvalidOperationException("Cannot submit request without an assigned GM");

            request.Status = RequestStatus.PendingGM;
            request.PMId = null; // Explicitly ensure PM is not assigned for direct-to-GM workflow
        }
        else
        {
            // Standard workflow: Submit to PM first
            if (request.PMId == null)
                throw new InvalidOperationException("Cannot submit request without an assigned PM");

            request.Status = RequestStatus.PendingPM;
        }

        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        var approverId = bypassPM ? request.GMId : request.PMId;
        var approverRole = bypassPM ? GMRoleLabel : PMRoleLabel;
        await DispatchOvertimeRequestNotificationAsync(request, approverId, approverRole);

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve submitted request");
    }

    public async Task<OvertimeRequestResponseDto> ApproveByPMAsync(int id, int pmId, ApprovalDecisionDto dto)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Validate status
        if (request.Status != RequestStatus.PendingPM)
            throw new InvalidOperationException($"Cannot approve by PM in {request.Status} status");

        // Validate PM
        if (request.PMId != pmId)
            throw new UnauthorizedAccessException("Only the assigned PM can approve this request");

        // Check if PM has final approval authority
        var pmUser = await _context.Users.FindAsync(pmId);
        if (pmUser?.CanFinalApproveOvertime == true)
        {
            // PM is final approver — skip GM escalation
            request.Status = RequestStatus.ApprovedGM;
            request.GMDecisionAt = DateTime.UtcNow;
            request.GMReason = "Auto-approved: PM has final approval authority";
            _logger.LogInformation("PM {PMId} has final approval authority — request {Id} approved without GM escalation", pmId, id);
        }
        else
        {
            // Standard flow: escalate to GM
            if (request.GMId == null)
                throw new InvalidOperationException("Cannot approve request without an assigned GM");

            request.Status = RequestStatus.PendingGM;
        }
        request.PMDecisionAt = DateTime.UtcNow;
        request.PMReason = dto.Reason;

        if (dto.ActualHours.HasValue)
            request.ActualHours = dto.ActualHours.Value;

        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        if (request.Status == RequestStatus.PendingGM)
        {
            // Standard escalation: ping the GM to approve, and the requester that PM approved.
            await DispatchOvertimeRequestNotificationAsync(request, request.GMId, GMRoleLabel);
            await DispatchRequesterStatusNotificationAsync(
                request, OvertimeRequestOutcome.PMApprovedPendingGM, request.PMReason, request.PMId);
        }
        else if (request.Status == RequestStatus.ApprovedGM)
        {
            // PM had final-approval authority — request is already fully approved.
            await DispatchRequesterStatusNotificationAsync(
                request, OvertimeRequestOutcome.FullyApproved, request.PMReason, request.PMId);
        }

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve approved request");
    }

    public async Task<OvertimeRequestResponseDto> DenyByPMAsync(int id, int pmId, ApprovalDecisionDto dto)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Validate status
        if (request.Status != RequestStatus.PendingPM)
            throw new InvalidOperationException($"Cannot deny by PM in {request.Status} status");

        // Validate PM
        if (request.PMId != pmId)
            throw new UnauthorizedAccessException("Only the assigned PM can deny this request");

        request.Status = RequestStatus.DeniedPM;
        request.PMDecisionAt = DateTime.UtcNow;
        request.PMReason = dto.Reason;

        if (dto.ActualHours.HasValue)
            request.ActualHours = dto.ActualHours.Value;

        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        await DispatchRequesterStatusNotificationAsync(
            request, OvertimeRequestOutcome.PMDenied, request.PMReason, request.PMId);

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve denied request");
    }

    public async Task<OvertimeRequestResponseDto> ApproveByGMAsync(int id, int gmId, ApprovalDecisionDto dto)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Validate status
        if (request.Status != RequestStatus.PendingGM)
            throw new InvalidOperationException($"Cannot approve by GM in {request.Status} status");

        // Validate GM
        if (request.GMId != gmId)
            throw new UnauthorizedAccessException("Only the assigned GM can approve this request");

        request.Status = RequestStatus.ApprovedGM;
        request.GMDecisionAt = DateTime.UtcNow;
        request.GMReason = dto.Reason;

        if (dto.ActualHours.HasValue)
            request.ActualHours = dto.ActualHours.Value;

        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        await DispatchRequesterStatusNotificationAsync(
            request, OvertimeRequestOutcome.FullyApproved, request.GMReason, request.GMId);

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve approved request");
    }

    public async Task<OvertimeRequestResponseDto> DenyByGMAsync(int id, int gmId, ApprovalDecisionDto dto)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Validate status
        if (request.Status != RequestStatus.PendingGM)
            throw new InvalidOperationException($"Cannot deny by GM in {request.Status} status");

        // Validate GM
        if (request.GMId != gmId)
            throw new UnauthorizedAccessException("Only the assigned GM can deny this request");

        request.Status = RequestStatus.DeniedGM;
        request.GMDecisionAt = DateTime.UtcNow;
        request.GMReason = dto.Reason;

        if (dto.ActualHours.HasValue)
            request.ActualHours = dto.ActualHours.Value;

        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        await DispatchRequesterStatusNotificationAsync(
            request, OvertimeRequestOutcome.GMDenied, request.GMReason, request.GMId);

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve denied request");
    }

    public async Task<OvertimeRequestResponseDto> UpdateActualHoursAsync(int id, UpdateActualHoursDto dto)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Allow updating actual hours in any status except Draft
        if (request.Status == RequestStatus.Draft)
            throw new InvalidOperationException("Cannot set actual hours for draft requests");

        request.ActualHours = dto.ActualHours;
        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve updated request");
    }

    public async Task<OvertimeRequestResponseDto> CancelAsync(int id)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        // Only allow cancellation in PendingPM or PendingGM status
        if (request.Status != RequestStatus.PendingPM && request.Status != RequestStatus.PendingGM)
            throw new InvalidOperationException($"Cannot cancel request in {request.Status} status");

        request.Status = RequestStatus.Cancelled;
        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve cancelled request");
    }

    public async Task<OvertimeRequestResponseDto> ReopenAsDraftAsync(int id)
    {
        var request = await _context.OvertimeRequests.FindAsync(id);
        if (request == null)
            throw new KeyNotFoundException($"Request with ID {id} not found");

        if (request.Status != RequestStatus.Cancelled)
            throw new InvalidOperationException($"Cannot reopen request in {request.Status} status. Only cancelled requests can be reopened.");

        request.Status = RequestStatus.Draft;
        request.PMDecisionAt = null;
        request.PMReason = null;
        request.GMDecisionAt = null;
        request.GMReason = null;
        request.LastUpdatedAt = DateTime.UtcNow;
        request.Version++;

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve reopened request");
    }

    #endregion

    #region Helper Methods

    /// <summary>
    /// Assigns PM from Project.ProjectManagerId and validates the user-selected GM.
    /// PM is resolved server-side; GM comes from the DTO (already mapped via AutoMapper).
    /// </summary>
    private async Task AssignApproversAsync(OvertimeRequestEntity request, int requesterId)
    {
        // 1. Resolve PM from Project.ProjectManagerId
        var project = await _context.Projects
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.ProjectCode == request.ProjectId);

        if (project?.ProjectManagerId != null)
        {
            // Don't assign the requester as their own PM
            if (project.ProjectManagerId.Value != requesterId)
            {
                request.PMId = project.ProjectManagerId;
            }
        }

        // 2. Validate GM if provided (GM comes from DTO via AutoMapper)
        if (request.GMId.HasValue)
        {
            var gmUser = await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == request.GMId.Value && u.IsActive);

            if (gmUser == null)
                throw new KeyNotFoundException(
                    $"GM with ID {request.GMId.Value} not found or is inactive.");

            if (gmUser.Role != OvertimeRequest.DataAccess.Entities.Users.UserRole.GM)
                throw new InvalidOperationException(
                    $"User {gmUser.DisplayName} does not have the GM role.");
        }

        // Note: Drafts can be saved without PM or GM.
        // SubmitAsync will enforce the required approvers based on workflow type.
    }

    /// <summary>
    /// Apply filtering to the query based on pagination parameters
    /// </summary>
    private IQueryable<OvertimeRequestEntity> ApplyFilters(IQueryable<OvertimeRequestEntity> query, PaginationParameters parameters)
    {
        // Filter by status
        if (!string.IsNullOrEmpty(parameters.Status))
        {
            if (Enum.TryParse<RequestStatus>(parameters.Status, true, out var status))
            {
                query = query.Where(r => r.Status == status);
            }
        }

        // Search in ProjectName, ProjectCode, DisplayName, and Id
        if (!string.IsNullOrEmpty(parameters.Search))
        {
            var searchLower = parameters.Search.ToLower();
            var searchTrimmed = parameters.Search.TrimStart('#');
            int.TryParse(searchTrimmed, out var searchId);
            query = query.Where(r =>
                r.ProjectName.ToLower().Contains(searchLower) ||
                r.ProjectId.ToLower().Contains(searchLower) ||
                r.Requester.DisplayName.ToLower().Contains(searchLower) ||
                (searchId > 0 && r.Id == searchId));
        }

        // Filter by date range
        if (parameters.FromDate.HasValue)
        {
            query = query.Where(r => r.RequestedAt >= parameters.FromDate.Value);
        }

        if (parameters.ToDate.HasValue)
        {
            query = query.Where(r => r.RequestedAt <= parameters.ToDate.Value);
        }

        return query;
    }

    /// <summary>
    /// Apply sorting to the query based on pagination parameters
    /// </summary>
    private IQueryable<OvertimeRequestEntity> ApplySorting(
        IQueryable<OvertimeRequestEntity> query,
        PaginationParameters parameters,
        string defaultSortBy = "RequestedAt",
        string defaultSortOrder = "desc")
    {
        var sortBy = string.IsNullOrEmpty(parameters.SortBy) ? defaultSortBy : parameters.SortBy;
        var sortOrder = string.IsNullOrEmpty(parameters.SortOrder) ? defaultSortOrder : parameters.SortOrder;
        var isDescending = sortOrder.ToLower() == "desc";

        query = sortBy.ToLower() switch
        {
            "requestedat" => isDescending
                ? query.OrderByDescending(r => r.RequestedAt)
                : query.OrderBy(r => r.RequestedAt),
            "status" => isDescending
                ? query.OrderByDescending(r => r.Status)
                : query.OrderBy(r => r.Status),
            "estimatedhours" => isDescending
                ? query.OrderByDescending(r => r.EstimatedHours)
                : query.OrderBy(r => r.EstimatedHours),
            "actualhours" => isDescending
                ? query.OrderByDescending(r => r.ActualHours)
                : query.OrderBy(r => r.ActualHours),
            "projectname" => isDescending
                ? query.OrderByDescending(r => r.ProjectName)
                : query.OrderBy(r => r.ProjectName),
            "pmdecisionat" => isDescending
                ? query.OrderByDescending(r => r.PMDecisionAt)
                : query.OrderBy(r => r.PMDecisionAt),
            "gmdecisionat" => isDescending
                ? query.OrderByDescending(r => r.GMDecisionAt)
                : query.OrderBy(r => r.GMDecisionAt),
            _ => isDescending
                ? query.OrderByDescending(r => r.RequestedAt)
                : query.OrderBy(r => r.RequestedAt)
        };

        return query;
    }

    #endregion
}
