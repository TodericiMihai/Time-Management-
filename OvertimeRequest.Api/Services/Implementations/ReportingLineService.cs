using AutoMapper;
using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Hierarchy;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Projects;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Users;
using ManagerRole = OvertimeRequest.DataAccess.Entities.Users.ManagerRole;

namespace OvertimeRequest.Api.Services.Implementations;

/// <summary>
/// Service implementation for reporting line operations
/// Follows Single Responsibility Principle (SRP) - manages only reporting line logic
/// Follows Open/Closed Principle (OCP) - open for extension via project filtering
/// </summary>
public class ReportingLineService : IReportingLineService
{
    private readonly OvertimeDbContext _context;
    private readonly IMapper _mapper;
    private readonly IProjectsService _projectsService;

    public ReportingLineService(OvertimeDbContext context, IMapper mapper, IProjectsService projectsService)
    {
        _context = context;
        _mapper = mapper;
        _projectsService = projectsService;
    }

    public async Task<ReportingLineResponseDto> CreateAsync(CreateReportingLineDto dto)
    {
        // Validate ProjectId is provided (required field)
        if (string.IsNullOrWhiteSpace(dto.ProjectId))
            throw new ArgumentException("ProjectId is required", nameof(dto.ProjectId));

        // Validate reporter exists
        var reporter = await _context.Users.FindAsync(dto.ReporterId);
        if (reporter == null)
            throw new KeyNotFoundException($"Reporter with ID {dto.ReporterId} not found");

        // Validate manager exists
        var manager = await _context.Users.FindAsync(dto.ManagerId);
        if (manager == null)
            throw new KeyNotFoundException($"Manager with ID {dto.ManagerId} not found");

        // Prevent self-reporting (reporter cannot be their own manager)
        if (dto.ReporterId == dto.ManagerId)
            throw new InvalidOperationException("Reporter cannot be their own manager");

        // Parse manager role
        if (!Enum.TryParse<ManagerRole>(dto.ManagerRole, out var managerRole))
            throw new ArgumentException($"Invalid manager role: {dto.ManagerRole}. Must be 'PM' or 'GM'");

        // Check if reporter already has a reporting line for this project and role
        // The unique constraint in the database will also catch this, but we provide a better error message
        var existingReportingLine = await _context.ReportingLines
            .FirstOrDefaultAsync(rl =>
                rl.ReporterId == dto.ReporterId &&
                rl.ProjectId == dto.ProjectId &&
                rl.ManagerRole == managerRole);

        if (existingReportingLine != null)
            throw new InvalidOperationException(
                $"Reporter {dto.ReporterId} already has a {managerRole} reporting line for project {dto.ProjectId}");

        // Create new reporting line (following Domain-Driven Design principles)
        var reportingLine = new ReportingLine
        {
            ReporterId = dto.ReporterId,
            ManagerId = dto.ManagerId,
            ManagerRole = managerRole,
            ProjectId = dto.ProjectId
        };

        _context.ReportingLines.Add(reportingLine);
        await _context.SaveChangesAsync();

        return await GetByIdAsync(reportingLine.Id)
            ?? throw new InvalidOperationException("Failed to retrieve created reporting line");
    }

    public async Task<List<ReportingLineResponseDto>> BulkCreateAsync(BulkCreateReportingLineDto dto)
    {
        // Parse manager role
        if (!Enum.TryParse<ManagerRole>(dto.ManagerRole, out var managerRole))
            throw new ArgumentException($"Invalid manager role: {dto.ManagerRole}");

        // Validate ProjectId
        if (string.IsNullOrWhiteSpace(dto.ProjectId))
            throw new ArgumentException("ProjectId is required");

        // Validate GM exists
        var gm = await _context.Users.FindAsync(dto.GMId);
        if (gm == null)
            throw new KeyNotFoundException($"GM with ID {dto.GMId} not found");
        if (gm.Role != UserRole.GM)
            throw new InvalidOperationException($"User {gm.DisplayName} has role {gm.Role} but expected GM");

        // Validate Manager exists
        var manager = await _context.Users.FindAsync(dto.ManagerId);
        if (manager == null)
            throw new KeyNotFoundException($"Manager with ID {dto.ManagerId} not found");

        // Validate Manager has correct role
        var expectedManagerUserRole = managerRole == ManagerRole.PM ? UserRole.PM : UserRole.GM;
        if (manager.Role != expectedManagerUserRole)
            throw new InvalidOperationException(
                $"User {manager.DisplayName} has role {manager.Role} but ManagerRole is {managerRole}. " +
                $"Expected user role: {expectedManagerUserRole}");

        // Validate all Reporters exist
        var reporters = await _context.Users
            .Where(u => dto.ReporterIds.Contains(u.Id))
            .ToListAsync();

        var missingReporterIds = dto.ReporterIds.Except(reporters.Select(r => r.Id)).ToList();
        if (missingReporterIds.Any())
            throw new KeyNotFoundException(
                $"Reporters with IDs {string.Join(", ", missingReporterIds)} not found");

        // Check for existing reporting lines (duplicates)
        var existingReportingLines = await _context.ReportingLines
            .Where(rl =>
                dto.ReporterIds.Contains(rl.ReporterId) &&
                rl.ProjectId == dto.ProjectId &&
                rl.ManagerRole == managerRole)
            .ToListAsync();

        if (existingReportingLines.Any())
        {
            var duplicateReporterIds = existingReportingLines.Select(rl => rl.ReporterId);
            var duplicateReporters = reporters.Where(r => duplicateReporterIds.Contains(r.Id))
                .Select(r => r.DisplayName);
            throw new InvalidOperationException(
                $"Reporting lines already exist for users: {string.Join(", ", duplicateReporters)} " +
                $"on project {dto.ProjectId} with manager role {managerRole}");
        }

        // Create reporting lines in a transaction
        using var transaction = await _context.Database.BeginTransactionAsync();

        try
        {
            var reportingLines = new List<ReportingLine>();

            // Create User → Manager reporting lines (PM or GM)
            foreach (var reporterId in dto.ReporterIds)
            {
                var reportingLine = new ReportingLine
                {
                    ReporterId = reporterId,
                    ManagerId = dto.ManagerId,
                    ManagerRole = managerRole,
                    ProjectId = dto.ProjectId
                };

                reportingLines.Add(reportingLine);
            }

            // If ManagerRole is PM, also create PM → GM reporting line
            if (managerRole == ManagerRole.PM && dto.ManagerId != dto.GMId)
            {
                // Check if PM → GM relationship already exists for this project
                var existingPMtoGM = await _context.ReportingLines
                    .FirstOrDefaultAsync(rl =>
                        rl.ReporterId == dto.ManagerId &&
                        rl.ManagerId == dto.GMId &&
                        rl.ManagerRole == ManagerRole.GM &&
                        rl.ProjectId == dto.ProjectId);

                if (existingPMtoGM == null)
                {
                    var pmToGmLine = new ReportingLine
                    {
                        ReporterId = dto.ManagerId, // PM reports to
                        ManagerId = dto.GMId,        // GM
                        ManagerRole = ManagerRole.GM,
                        ProjectId = dto.ProjectId
                    };

                    reportingLines.Add(pmToGmLine);
                }
            }

            _context.ReportingLines.AddRange(reportingLines);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            // Reload with navigation properties
            var createdIds = reportingLines.Select(rl => rl.Id).ToList();
            var result = await _context.ReportingLines
                .Include(rl => rl.Reporter)
                .Include(rl => rl.Manager)
                .Where(rl => createdIds.Contains(rl.Id))
                .ToListAsync();

            return _mapper.Map<List<ReportingLineResponseDto>>(result);
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<ReportingLineResponseDto?> GetByIdAsync(int id)
    {
        var reportingLine = await _context.ReportingLines
            .Include(rl => rl.Reporter)
            .Include(rl => rl.Manager)
            .FirstOrDefaultAsync(rl => rl.Id == id);

        if (reportingLine == null)
            return null;

        return _mapper.Map<ReportingLineResponseDto>(reportingLine);
    }

    public async Task<List<ReportingLineResponseDto>> GetAllAsync(string? projectId = null)
    {
        // Start with base query
        var query = _context.ReportingLines
            .Include(rl => rl.Reporter)
            .Include(rl => rl.Manager)
            .AsQueryable();

        // Apply project filter if provided (Open/Closed Principle - open for extension)
        if (!string.IsNullOrWhiteSpace(projectId))
        {
            query = query.Where(rl => rl.ProjectId == projectId);
        }

        var reportingLines = await query
            .OrderBy(rl => rl.ProjectId)
            .ThenBy(rl => rl.Reporter.DisplayName)
            .ToListAsync();

        return _mapper.Map<List<ReportingLineResponseDto>>(reportingLines);
    }

    public async Task<List<ReportingLineResponseDto>> GetByManagerIdAsync(int managerId, string? projectId = null)
    {
        // Start with base query filtering by manager
        var query = _context.ReportingLines
            .Include(rl => rl.Reporter)
            .Include(rl => rl.Manager)
            .Where(rl => rl.ManagerId == managerId);

        // Apply project filter if provided (Separation of Concerns)
        if (!string.IsNullOrWhiteSpace(projectId))
        {
            query = query.Where(rl => rl.ProjectId == projectId);
        }

        var reportingLines = await query
            .OrderBy(rl => rl.ProjectId)
            .ThenBy(rl => rl.Reporter.DisplayName)
            .ToListAsync();

        return _mapper.Map<List<ReportingLineResponseDto>>(reportingLines);
    }

    public async Task<ReportingLineResponseDto?> GetByReporterIdAsync(int reporterId, string projectId)
    {
        // Validate ProjectId is provided (Interface Segregation Principle - require only what's needed)
        if (string.IsNullOrWhiteSpace(projectId))
            throw new ArgumentException("ProjectId is required", nameof(projectId));

        // Find reporting line for specific reporter on specific project
        // This query uses the composite index (ReporterId, ProjectId) for optimal performance
        var reportingLine = await _context.ReportingLines
            .Include(rl => rl.Reporter)
            .Include(rl => rl.Manager)
            .FirstOrDefaultAsync(rl =>
                rl.ReporterId == reporterId &&
                rl.ProjectId == projectId);

        if (reportingLine == null)
            return null;

        return _mapper.Map<ReportingLineResponseDto>(reportingLine);
    }

    public async Task<ReportingLineResponseDto> UpdateAsync(int id, UpdateReportingLineDto dto)
    {
        var reportingLine = await _context.ReportingLines.FindAsync(id);
        if (reportingLine == null)
            throw new KeyNotFoundException($"Reporting line with ID {id} not found");

        // Update manager if provided
        if (dto.ManagerId.HasValue)
        {
            var manager = await _context.Users.FindAsync(dto.ManagerId.Value);
            if (manager == null)
                throw new KeyNotFoundException($"Manager with ID {dto.ManagerId} not found");

            // Prevent circular reporting (reporter becoming their own manager)
            if (dto.ManagerId.Value == reportingLine.ReporterId)
                throw new InvalidOperationException("Reporter cannot be their own manager");

            reportingLine.ManagerId = dto.ManagerId.Value;
        }

        // Update manager role if provided
        if (!string.IsNullOrEmpty(dto.ManagerRole))
        {
            if (!Enum.TryParse<ManagerRole>(dto.ManagerRole, out var managerRole))
                throw new ArgumentException($"Invalid manager role: {dto.ManagerRole}. Must be 'PM' or 'GM'");

            reportingLine.ManagerRole = managerRole;
        }

        // Update ProjectId if provided
        if (!string.IsNullOrEmpty(dto.ProjectId))
        {
            // Check if new combination would violate unique constraint
            var conflictingLine = await _context.ReportingLines
                .FirstOrDefaultAsync(rl =>
                    rl.Id != id &&
                    rl.ReporterId == reportingLine.ReporterId &&
                    rl.ProjectId == dto.ProjectId &&
                    rl.ManagerRole == reportingLine.ManagerRole);

            if (conflictingLine != null)
                throw new InvalidOperationException(
                    $"Reporter {reportingLine.ReporterId} already has a {reportingLine.ManagerRole} reporting line for project {dto.ProjectId}");

            reportingLine.ProjectId = dto.ProjectId;
        }

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id)
            ?? throw new InvalidOperationException("Failed to retrieve updated reporting line");
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var reportingLine = await _context.ReportingLines.FindAsync(id);
        if (reportingLine == null)
            return false;

        _context.ReportingLines.Remove(reportingLine);
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<List<string>> GetUserProjectsAsync(int userId)
    {
        // Get all unique project IDs where the user is a reporter
        var projectIds = await _context.ReportingLines
            .Where(rl => rl.ReporterId == userId)
            .Select(rl => rl.ProjectId)
            .Distinct()
            .OrderBy(p => p)
            .ToListAsync();

        return projectIds;
    }

    public async Task<bool> HasAccessToProjectAsync(int userId, string projectId)
    {
        // 1. Check if user is the Project Manager (via Project.ProjectManagerId)
        var isProjectManager = await _context.Projects
            .AnyAsync(p => p.ProjectCode == projectId &&
                          p.ProjectManagerId == userId &&
                          !p.IsArchived);

        if (isProjectManager)
        {
            return true;
        }

        // 2. Check if user has an active ProjectAssignment
        var hasAssignment = await _context.ProjectAssignments
            .AnyAsync(pa => pa.ProjectCode == projectId &&
                           pa.UserId == userId &&
                           pa.RemovedAt == null);

        if (hasAssignment)
        {
            return true;
        }

        // 3. Check if user is Admin or GM (global access)
        var user = await _context.Users.FindAsync(userId);
        if (user != null && (user.Role == UserRole.Admin || user.Role == UserRole.GM))
        {
            return true;
        }

        // 4. Legacy: Check ReportingLine for backwards compatibility with existing data
        var hasAccessAsReporter = await _context.ReportingLines
            .AnyAsync(rl => rl.ReporterId == userId && rl.ProjectId == projectId);

        if (hasAccessAsReporter)
        {
            return true;
        }

        // Also check if user is a manager on this project via ReportingLine
        var hasAccessAsManager = await _context.ReportingLines
            .AnyAsync(rl => rl.ManagerId == userId && rl.ProjectId == projectId);

        return hasAccessAsManager;
    }

    public async Task<List<UserProjectDto>> GetUserProjectsWithDetailsAsync(int userId)
    {
        // Collect project codes from multiple sources
        var userProjectIds = new HashSet<string>();

        // 1. Projects where user has active ProjectAssignment (PRIMARY SOURCE)
        var assignedProjectCodes = await _context.ProjectAssignments
            .Where(pa => pa.UserId == userId && pa.RemovedAt == null)
            .Select(pa => pa.ProjectCode)
            .Distinct()
            .ToListAsync();

        foreach (var projectCode in assignedProjectCodes)
        {
            userProjectIds.Add(projectCode);
        }

        // 2. Projects where user is the ProjectManager (via Project.ProjectManagerId)
        var projectManagerProjectCodes = await _context.Projects
            .Where(p => p.ProjectManagerId == userId && !p.IsArchived)
            .Select(p => p.ProjectCode)
            .Distinct()
            .ToListAsync();

        foreach (var projectCode in projectManagerProjectCodes)
        {
            userProjectIds.Add(projectCode);
        }

        // 3. Legacy: Projects where user is a manager (GM or PM) via ReportingLines
        var managerProjectIds = await _context.ReportingLines
            .Where(rl => rl.ManagerId == userId)
            .Select(rl => rl.ProjectId)
            .Distinct()
            .ToListAsync();

        foreach (var projectId in managerProjectIds)
        {
            userProjectIds.Add(projectId);
        }

        // 4. Legacy: Projects where user is a reporter via ReportingLines
        var reporterProjectIds = await _context.ReportingLines
            .Where(rl => rl.ReporterId == userId)
            .Select(rl => rl.ProjectId)
            .Distinct()
            .ToListAsync();

        foreach (var projectId in reporterProjectIds)
        {
            userProjectIds.Add(projectId);
        }

        if (!userProjectIds.Any())
        {
            return new List<UserProjectDto>();
        }

        // Get ALL projects (not just active) - users should see projects they're assigned to
        // even if the project is outside its active date range or archived
        // The ReportingLine assignment is the source of truth for authorization
        var allProjects = await _projectsService.GetAllProjectsAsync();

        // Filter to only projects where user has access and map to UserProjectDto
        var userProjects = allProjects
            .Where(p => userProjectIds.Contains(p.ProjectCode))
            .Select(p => new UserProjectDto
            {
                ProjectId = p.ProjectCode,
                ProjectCode = p.ProjectCode,
                ProjectDescription = p.ProjectDescription,
                StartDate = p.StartDate,
                EndDate = p.EndDate,
                IsActive = p.IsActive
            })
            .OrderBy(p => p.ProjectCode)
            .ToList();

        return userProjects;
    }
}
