using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Projects;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Projects;

namespace OvertimeRequest.Api.Services.Implementations;

/// <summary>
/// Service for managing project assignments (user-project relationships for time tracking)
/// </summary>
public class ProjectAssignmentService : IProjectAssignmentService
{
    private readonly OvertimeDbContext _context;
    private readonly ILogger<ProjectAssignmentService> _logger;

    public ProjectAssignmentService(
        OvertimeDbContext context,
        ILogger<ProjectAssignmentService> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task<ProjectAssignmentDto> AssignUserToProjectAsync(string projectCode, int userId, int assignedByUserId)
    {
        // Validate project exists
        var project = await _context.Projects
            .FirstOrDefaultAsync(p => p.ProjectCode == projectCode && !p.IsArchived);

        if (project == null)
        {
            throw new InvalidOperationException($"Project '{projectCode}' not found or is archived");
        }

        // Validate user exists
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
        {
            throw new InvalidOperationException($"User with ID {userId} not found");
        }

        // Validate assigning user exists
        var assignedBy = await _context.Users.FindAsync(assignedByUserId);
        if (assignedBy == null)
        {
            throw new InvalidOperationException($"Assigning user with ID {assignedByUserId} not found");
        }

        // Check if user is already assigned (active assignment)
        var existingAssignment = await _context.ProjectAssignments
            .FirstOrDefaultAsync(pa =>
                pa.ProjectCode == projectCode &&
                pa.UserId == userId &&
                pa.RemovedAt == null);

        if (existingAssignment != null)
        {
            throw new InvalidOperationException($"User {user.DisplayName} is already assigned to project {projectCode}");
        }

        // Create new assignment
        var assignment = new ProjectAssignment
        {
            ProjectCode = projectCode,
            UserId = userId,
            AssignedByUserId = assignedByUserId,
            AssignedAt = DateTime.UtcNow
        };

        _context.ProjectAssignments.Add(assignment);
        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "User {UserId} ({UserName}) assigned to project {ProjectCode} by user {AssignedByUserId}",
            userId, user.DisplayName, projectCode, assignedByUserId);

        return new ProjectAssignmentDto
        {
            Id = assignment.Id,
            ProjectCode = projectCode,
            ProjectDescription = project.ProjectDescription,
            UserId = userId,
            UserName = user.DisplayName,
            UserEmail = user.UPN,
            UserRole = user.Role.ToString(),
            AssignedByUserId = assignedByUserId,
            AssignedByName = assignedBy.DisplayName,
            AssignedAt = assignment.AssignedAt,
            IsActive = true
        };
    }

    /// <inheritdoc />
    public async Task RemoveUserFromProjectAsync(string projectCode, int userId)
    {
        var assignment = await _context.ProjectAssignments
            .FirstOrDefaultAsync(pa =>
                pa.ProjectCode == projectCode &&
                pa.UserId == userId &&
                pa.RemovedAt == null);

        if (assignment == null)
        {
            throw new InvalidOperationException($"No active assignment found for user {userId} on project {projectCode}");
        }

        assignment.RemovedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "User {UserId} removed from project {ProjectCode}",
            userId, projectCode);
    }

    /// <inheritdoc />
    public async Task<List<ProjectTeamMemberDto>> GetProjectTeamAsync(string projectCode)
    {
        var assignments = await _context.ProjectAssignments
            .Include(pa => pa.User)
            .Include(pa => pa.AssignedBy)
            .Where(pa => pa.ProjectCode == projectCode && pa.RemovedAt == null)
            .OrderBy(pa => pa.User.DisplayName)
            .ToListAsync();

        return assignments.Select(pa => new ProjectTeamMemberDto
        {
            UserId = pa.UserId,
            DisplayName = pa.User.DisplayName,
            Email = pa.User.UPN,
            Role = pa.User.Role.ToString(),
            AssignedAt = pa.AssignedAt,
            AssignedBy = pa.AssignedBy.DisplayName
        }).ToList();
    }

    /// <inheritdoc />
    public async Task<List<ProjectAssignmentDto>> GetUserAssignmentsAsync(int userId)
    {
        var assignments = await _context.ProjectAssignments
            .Include(pa => pa.Project)
            .Include(pa => pa.User)
            .Include(pa => pa.AssignedBy)
            .Where(pa => pa.UserId == userId && pa.RemovedAt == null)
            .OrderBy(pa => pa.ProjectCode)
            .ToListAsync();

        return assignments.Select(pa => new ProjectAssignmentDto
        {
            Id = pa.Id,
            ProjectCode = pa.ProjectCode,
            ProjectDescription = pa.Project.ProjectDescription,
            UserId = pa.UserId,
            UserName = pa.User.DisplayName,
            UserEmail = pa.User.UPN,
            UserRole = pa.User.Role.ToString(),
            AssignedByUserId = pa.AssignedByUserId,
            AssignedByName = pa.AssignedBy.DisplayName,
            AssignedAt = pa.AssignedAt,
            IsActive = true
        }).ToList();
    }

    /// <inheritdoc />
    public async Task<bool> HasProjectAccessAsync(int userId, string projectCode)
    {
        // 1. Check if user is the Project Manager
        var isProjectManager = await _context.Projects
            .AnyAsync(p =>
                p.ProjectCode == projectCode &&
                p.ProjectManagerId == userId &&
                !p.IsArchived);

        if (isProjectManager)
        {
            return true;
        }

        // 2. Check if user has an active ProjectAssignment
        var hasAssignment = await _context.ProjectAssignments
            .AnyAsync(pa =>
                pa.ProjectCode == projectCode &&
                pa.UserId == userId &&
                pa.RemovedAt == null);

        if (hasAssignment)
        {
            return true;
        }

        // 3. Check if user is Admin or GM (global access)
        var user = await _context.Users.FindAsync(userId);
        if (user != null && (user.Role.ToString() == "Admin" || user.Role.ToString() == "GM"))
        {
            return true;
        }

        return false;
    }

    /// <inheritdoc />
    public async Task<bool> IsUserAssignedAsync(int userId, string projectCode)
    {
        return await _context.ProjectAssignments
            .AnyAsync(pa =>
                pa.ProjectCode == projectCode &&
                pa.UserId == userId &&
                pa.RemovedAt == null);
    }

    /// <inheritdoc />
    public async Task<List<string>> GetUserProjectCodesAsync(int userId)
    {
        var projectCodes = new HashSet<string>();

        // 1. Projects where user is assigned
        var assignedProjects = await _context.ProjectAssignments
            .Where(pa => pa.UserId == userId && pa.RemovedAt == null)
            .Select(pa => pa.ProjectCode)
            .ToListAsync();

        foreach (var code in assignedProjects)
        {
            projectCodes.Add(code);
        }

        // 2. Projects where user is the Project Manager
        var managedProjects = await _context.Projects
            .Where(p => p.ProjectManagerId == userId && !p.IsArchived)
            .Select(p => p.ProjectCode)
            .ToListAsync();

        foreach (var code in managedProjects)
        {
            projectCodes.Add(code);
        }

        return projectCodes.OrderBy(c => c).ToList();
    }
}
