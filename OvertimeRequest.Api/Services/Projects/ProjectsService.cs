using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.External;
using OvertimeRequest.Api.DTOs.Projects;
using OvertimeRequest.Api.Repositories;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Projects;

namespace OvertimeRequest.Api.Services.Projects;

/// <summary>
/// Implementation of IProjectsService
/// Uses local database via IProjectRepository
/// Implements business logic for project operations
/// </summary>
public class ProjectsService : IProjectsService
{
    private readonly IProjectRepository _projectRepository;
    private readonly OvertimeDbContext _context;
    private readonly ILogger<ProjectsService> _logger;

    public ProjectsService(
        IProjectRepository projectRepository,
        OvertimeDbContext context,
        ILogger<ProjectsService> logger)
    {
        _projectRepository = projectRepository ?? throw new ArgumentNullException(nameof(projectRepository));
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    // ============================================
    // Read Operations
    // ============================================

    /// <inheritdoc />
    public async Task<List<ProjectDto>> GetAllProjectsAsync(bool includeArchived = false)
    {
        var projects = await _projectRepository.GetAllAsync(includeArchived);
        return projects.Select(MapToDto).ToList();
    }

    /// <inheritdoc />
    public async Task<List<ProjectDto>> GetActiveProjectsAsync()
    {
        var projects = await _projectRepository.GetActiveAsync();
        return projects.Select(MapToDto).ToList();
    }

    /// <inheritdoc />
    public async Task<ProjectDto?> GetProjectByCodeAsync(string projectCode)
    {
        if (string.IsNullOrWhiteSpace(projectCode))
        {
            throw new ArgumentException("Project code cannot be empty", nameof(projectCode));
        }

        var project = await _projectRepository.GetByCodeAsync(projectCode);
        return project != null ? MapToDto(project) : null;
    }

    /// <inheritdoc />
    public async Task<bool> ValidateProjectExistsAsync(string projectCode)
    {
        if (string.IsNullOrWhiteSpace(projectCode))
        {
            return false;
        }

        var project = await _projectRepository.GetByCodeAsync(projectCode);
        var isValid = project != null && project.IsActive;

        _logger.LogInformation("Project {ProjectCode} validation: {IsValid}", projectCode, isValid);

        return isValid;
    }

    /// <inheritdoc />
    public async Task<List<ProjectDto>> SearchProjectsAsync(string searchTerm, bool activeOnly = true)
    {
        var projects = await _projectRepository.SearchAsync(searchTerm, activeOnly);
        return projects.Select(MapToDto).ToList();
    }

    /// <inheritdoc />
    public async Task<List<ProjectSummaryDto>> GetProjectSummariesAsync(bool activeOnly = true)
    {
        var projects = activeOnly
            ? await _projectRepository.GetActiveAsync()
            : await _projectRepository.GetAllAsync();

        return projects.Select(p => new ProjectSummaryDto
        {
            ProjectCode = p.ProjectCode,
            ProjectDescription = p.ProjectDescription,
            ProjectManagerId = p.ProjectManagerId,
            ProjectManagerName = p.ProjectManager?.DisplayName
        }).ToList();
    }

    /// <inheritdoc />
    public async Task<List<ProjectSummaryDto>> GetUserAssignedProjectsAsync(int userId)
    {
        // Get distinct project codes where this user has an active assignment
        var userProjectCodes = await _context.ProjectAssignments
            .Where(pa => pa.UserId == userId && pa.RemovedAt == null)
            .Select(pa => pa.ProjectCode)
            .Distinct()
            .ToListAsync();

        if (!userProjectCodes.Any())
        {
            _logger.LogInformation("User {UserId} has no assigned projects", userId);
            return new List<ProjectSummaryDto>();
        }

        // Get projects from local database
        var allProjects = await _projectRepository.GetAllAsync(includeArchived: false);

        // Filter to only projects where user has active assignment
        var assignedProjects = allProjects
            .Where(p => userProjectCodes.Contains(p.ProjectCode))
            .Select(p => new ProjectSummaryDto
            {
                ProjectCode = p.ProjectCode,
                ProjectDescription = p.ProjectDescription,
                ProjectManagerId = p.ProjectManagerId,
                ProjectManagerName = p.ProjectManager?.DisplayName
            })
            .ToList();

        _logger.LogInformation("Found {Count} assigned projects for user {UserId}",
            assignedProjects.Count, userId);

        return assignedProjects;
    }

    /// <inheritdoc />
    public async Task<List<ProjectDto>> GetProjectsByManagerAsync(int managerId, bool includeArchived = false)
    {
        var projects = await _projectRepository.GetByManagerIdAsync(managerId, includeArchived);
        return projects.Select(MapToDto).ToList();
    }

    /// <inheritdoc />
    public async Task<List<ProjectDto>> GetAllProjectsWithDetailsAsync(bool includeArchived = false)
    {
        var projects = await _projectRepository.GetAllWithDetailsAsync(includeArchived);
        return projects.Select(MapToDto).ToList();
    }

    /// <inheritdoc />
    public async Task<ProjectsOverviewDto> GetProjectsOverviewAsync()
    {
        var allProjects = await _projectRepository.GetAllAsync(includeArchived: true);
        var now = DateTime.UtcNow;

        // Count by type
        var projectsByType = allProjects
            .Where(p => !p.IsArchived)
            .GroupBy(p => p.ProjectType)
            .Select(g => new ProjectTypeCountDto
            {
                ProjectType = g.Key,
                TypeDisplayName = GetProjectTypeDisplayName(g.Key),
                Count = g.Count()
            })
            .OrderByDescending(x => x.Count)
            .ToList();

        // Status breakdown
        var activeProjects = allProjects.Where(p => !p.IsArchived).ToList();
        var statusBreakdown = new ProjectStatusBreakdownDto
        {
            CurrentlyActive = activeProjects.Count(p =>
                (!p.StartDate.HasValue || p.StartDate.Value <= now) &&
                (!p.EndDate.HasValue || p.EndDate.Value >= now)),
            NotStarted = activeProjects.Count(p =>
                p.StartDate.HasValue && p.StartDate.Value > now),
            Completed = activeProjects.Count(p =>
                p.EndDate.HasValue && p.EndDate.Value < now),
            NoDatesSet = activeProjects.Count(p =>
                !p.StartDate.HasValue && !p.EndDate.HasValue)
        };

        // Get total team members count
        var totalTeamMembers = await _context.ProjectAssignments
            .Where(pa => pa.RemovedAt == null)
            .Select(pa => pa.UserId)
            .Distinct()
            .CountAsync();

        // Projects without manager
        var projectsWithoutManager = allProjects.Count(p => !p.IsArchived && !p.ProjectManagerId.HasValue);

        var overview = new ProjectsOverviewDto
        {
            TotalProjects = allProjects.Count,
            ActiveProjects = allProjects.Count(p => !p.IsArchived),
            ArchivedProjects = allProjects.Count(p => p.IsArchived),
            ProjectsByType = projectsByType,
            StatusBreakdown = statusBreakdown,
            TotalTeamMembers = totalTeamMembers,
            ProjectsWithoutManager = projectsWithoutManager
        };

        _logger.LogInformation("Generated projects overview: {TotalProjects} total, {ActiveProjects} active",
            overview.TotalProjects, overview.ActiveProjects);

        return overview;
    }

    private static string GetProjectTypeDisplayName(string? projectType)
    {
        return projectType switch
        {
            "P" => "Proiectare",
            "PE" => "Proiectare + Execuție",
            "E" => "Execuție",
            "S" => "Suport",
            null => "Unspecified",
            _ => projectType
        };
    }

    // ============================================
    // CRUD Operations
    // ============================================

    /// <inheritdoc />
    public async Task<ProjectDto> CreateProjectAsync(CreateProjectDto dto)
    {
        // Check if project code already exists
        if (await _projectRepository.ExistsAsync(dto.ProjectCode))
        {
            throw new InvalidOperationException($"Project with code '{dto.ProjectCode}' already exists");
        }

        // Validate project manager exists if provided
        if (dto.ProjectManagerId.HasValue)
        {
            var managerExists = await _context.Users.AnyAsync(u => u.Id == dto.ProjectManagerId.Value);
            if (!managerExists)
            {
                throw new InvalidOperationException($"User with ID {dto.ProjectManagerId.Value} not found");
            }
        }

        var project = new Project
        {
            ProjectCode = dto.ProjectCode,
            ProjectDescription = dto.ProjectDescription,
            ProjectManagerId = dto.ProjectManagerId,
            StartDate = dto.StartDate.HasValue ? DateTime.SpecifyKind(dto.StartDate.Value, DateTimeKind.Utc) : null,
            EndDate = dto.EndDate.HasValue ? DateTime.SpecifyKind(dto.EndDate.Value, DateTimeKind.Utc) : null,
            ProjectType = dto.ProjectType,
            Location = dto.Location,
            IsArchived = false
        };

        var createdProject = await _projectRepository.CreateAsync(project);

        _logger.LogInformation("Created project {ProjectCode} with ID {ProjectId}",
            createdProject.ProjectCode, createdProject.Id);

        return MapToDto(createdProject);
    }

    /// <inheritdoc />
    public async Task<ProjectDto> UpdateProjectAsync(string projectCode, UpdateProjectDto dto)
    {
        var existingProject = await _projectRepository.GetByCodeAsync(projectCode);
        if (existingProject == null)
        {
            throw new InvalidOperationException($"Project with code '{projectCode}' not found");
        }

        // Validate project manager exists if provided
        if (dto.ProjectManagerId.HasValue)
        {
            var managerExists = await _context.Users.AnyAsync(u => u.Id == dto.ProjectManagerId.Value);
            if (!managerExists)
            {
                throw new InvalidOperationException($"User with ID {dto.ProjectManagerId.Value} not found");
            }
        }

        // Update only provided fields
        if (dto.ProjectDescription != null)
            existingProject.ProjectDescription = dto.ProjectDescription;

        // Allow setting ProjectManagerId to null (removing manager)
        existingProject.ProjectManagerId = dto.ProjectManagerId;

        if (dto.StartDate.HasValue)
            existingProject.StartDate = DateTime.SpecifyKind(dto.StartDate.Value, DateTimeKind.Utc);

        if (dto.EndDate.HasValue)
            existingProject.EndDate = DateTime.SpecifyKind(dto.EndDate.Value, DateTimeKind.Utc);

        if (dto.ProjectType != null)
            existingProject.ProjectType = dto.ProjectType;

        if (dto.Location != null)
            existingProject.Location = dto.Location;

        var updatedProject = await _projectRepository.UpdateAsync(existingProject);

        _logger.LogInformation("Updated project {ProjectCode}", projectCode);

        return MapToDto(updatedProject);
    }

    /// <inheritdoc />
    public async Task DeleteProjectAsync(string projectCode)
    {
        await _projectRepository.DeleteAsync(projectCode);
        _logger.LogInformation("Archived project {ProjectCode}", projectCode);
    }

    /// <inheritdoc />
    public async Task RestoreProjectAsync(string projectCode)
    {
        await _projectRepository.RestoreAsync(projectCode);
        _logger.LogInformation("Restored project {ProjectCode}", projectCode);
    }

    // ============================================
    // Private Helper Methods
    // ============================================

    private static ProjectDto MapToDto(Project project)
    {
        return new ProjectDto
        {
            Id = project.Id,
            ProjectCode = project.ProjectCode,
            ProjectDescription = project.ProjectDescription,
            ProjectManagerId = project.ProjectManagerId,
            ProjectManagerName = project.ProjectManager?.DisplayName,
            StartDate = project.StartDate,
            EndDate = project.EndDate,
            CreatedAt = project.CreatedAt,
            UpdatedAt = project.UpdatedAt,
            ProjectType = project.ProjectType,
            Location = project.Location,
            IsArchived = project.IsArchived
        };
    }
}
