using Microsoft.EntityFrameworkCore;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Projects;

namespace OvertimeRequest.Api.Repositories;

/// <summary>
/// Repository implementation for Project entity operations
/// Uses Entity Framework Core for data access
/// </summary>
public class ProjectRepository : IProjectRepository
{
    private readonly OvertimeDbContext _context;
    private readonly ILogger<ProjectRepository> _logger;

    public ProjectRepository(OvertimeDbContext context, ILogger<ProjectRepository> logger)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    /// <inheritdoc />
    public async Task<List<Project>> GetAllAsync(bool includeArchived = false)
    {
        var query = _context.Projects
            .Include(p => p.ProjectManager)
            .AsNoTracking();

        if (!includeArchived)
        {
            query = query.Where(p => !p.IsArchived);
        }

        var projects = await query
            .OrderBy(p => p.ProjectCode)
            .ToListAsync();

        _logger.LogInformation("Retrieved {Count} projects (includeArchived: {IncludeArchived})",
            projects.Count, includeArchived);

        return projects;
    }

    /// <inheritdoc />
    public async Task<List<Project>> GetActiveAsync()
    {
        var now = DateTime.UtcNow;

        var projects = await _context.Projects
            .Include(p => p.ProjectManager)
            .AsNoTracking()
            .Where(p => !p.IsArchived &&
                (!p.StartDate.HasValue || p.StartDate.Value <= now) &&
                (!p.EndDate.HasValue || p.EndDate.Value >= now))
            .OrderBy(p => p.ProjectCode)
            .ToListAsync();

        _logger.LogInformation("Retrieved {Count} active projects", projects.Count);

        return projects;
    }

    /// <inheritdoc />
    public async Task<Project?> GetByCodeAsync(string projectCode)
    {
        if (string.IsNullOrWhiteSpace(projectCode))
        {
            return null;
        }

        var project = await _context.Projects
            .Include(p => p.ProjectManager)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.ProjectCode == projectCode);

        if (project == null)
        {
            _logger.LogWarning("Project with code {ProjectCode} not found", projectCode);
        }

        return project;
    }

    /// <inheritdoc />
    public async Task<Project?> GetByIdAsync(int id)
    {
        var project = await _context.Projects
            .Include(p => p.ProjectManager)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id);

        if (project == null)
        {
            _logger.LogWarning("Project with ID {ProjectId} not found", id);
        }

        return project;
    }

    /// <inheritdoc />
    public async Task<List<Project>> SearchAsync(string searchTerm, bool activeOnly = true)
    {
        var query = _context.Projects
            .Include(p => p.ProjectManager)
            .AsNoTracking();

        if (activeOnly)
        {
            var now = DateTime.UtcNow;
            query = query.Where(p => !p.IsArchived &&
                (!p.StartDate.HasValue || p.StartDate.Value <= now) &&
                (!p.EndDate.HasValue || p.EndDate.Value >= now));
        }

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var lowerSearchTerm = searchTerm.ToLower();
            query = query.Where(p =>
                p.ProjectCode.ToLower().Contains(lowerSearchTerm) ||
                p.ProjectDescription.ToLower().Contains(lowerSearchTerm) ||
                (p.ProjectManager != null && p.ProjectManager.DisplayName.ToLower().Contains(lowerSearchTerm)));
        }

        var projects = await query
            .OrderBy(p => p.ProjectCode)
            .ToListAsync();

        _logger.LogInformation("Search for '{SearchTerm}' returned {Count} results (activeOnly: {ActiveOnly})",
            searchTerm, projects.Count, activeOnly);

        return projects;
    }

    /// <inheritdoc />
    public async Task<List<Project>> GetByManagerIdAsync(int managerId, bool includeArchived = false)
    {
        var query = _context.Projects
            .Include(p => p.ProjectManager)
            .AsNoTracking()
            .Where(p => p.ProjectManagerId == managerId);

        if (!includeArchived)
        {
            query = query.Where(p => !p.IsArchived);
        }

        var projects = await query
            .OrderBy(p => p.ProjectCode)
            .ToListAsync();

        _logger.LogInformation("Retrieved {Count} projects for manager {ManagerId} (includeArchived: {IncludeArchived})",
            projects.Count, managerId, includeArchived);

        return projects;
    }

    /// <inheritdoc />
    public async Task<bool> ExistsAsync(string projectCode)
    {
        if (string.IsNullOrWhiteSpace(projectCode))
        {
            return false;
        }

        return await _context.Projects.AnyAsync(p => p.ProjectCode == projectCode);
    }

    /// <inheritdoc />
    public async Task<Project> CreateAsync(Project project)
    {
        project.CreatedAt = DateTime.UtcNow;
        project.UpdatedAt = DateTime.UtcNow;

        _context.Projects.Add(project);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Created project {ProjectCode} with ID {ProjectId}",
            project.ProjectCode, project.Id);

        // Reload with navigation properties
        return (await GetByIdAsync(project.Id))!;
    }

    /// <inheritdoc />
    public async Task<Project> UpdateAsync(Project project)
    {
        var existingProject = await _context.Projects.FindAsync(project.Id);
        if (existingProject == null)
        {
            throw new InvalidOperationException($"Project with ID {project.Id} not found");
        }

        // Update properties
        existingProject.ProjectDescription = project.ProjectDescription;
        existingProject.ProjectManagerId = project.ProjectManagerId;
        existingProject.StartDate = project.StartDate;
        existingProject.EndDate = project.EndDate;
        existingProject.ProjectType = project.ProjectType;
        existingProject.Location = project.Location;
        existingProject.IsArchived = project.IsArchived;
        existingProject.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Updated project {ProjectCode} (ID: {ProjectId})",
            existingProject.ProjectCode, existingProject.Id);

        // Reload with navigation properties
        return (await GetByIdAsync(existingProject.Id))!;
    }

    /// <inheritdoc />
    public async Task DeleteAsync(string projectCode)
    {
        var project = await _context.Projects
            .FirstOrDefaultAsync(p => p.ProjectCode == projectCode);

        if (project == null)
        {
            throw new InvalidOperationException($"Project with code {projectCode} not found");
        }

        project.IsArchived = true;
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Archived project {ProjectCode} (ID: {ProjectId})",
            projectCode, project.Id);
    }

    /// <inheritdoc />
    public async Task RestoreAsync(string projectCode)
    {
        var project = await _context.Projects
            .FirstOrDefaultAsync(p => p.ProjectCode == projectCode);

        if (project == null)
        {
            throw new InvalidOperationException($"Project with code {projectCode} not found");
        }

        project.IsArchived = false;
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Restored project {ProjectCode} (ID: {ProjectId})",
            projectCode, project.Id);
    }

    /// <inheritdoc />
    public async Task<List<Project>> GetAllWithDetailsAsync(bool includeArchived = false)
    {
        var query = _context.Projects
            .Include(p => p.ProjectManager)
            .AsNoTracking();

        if (!includeArchived)
        {
            query = query.Where(p => !p.IsArchived);
        }

        var projects = await query
            .OrderBy(p => p.ProjectCode)
            .ToListAsync();

        _logger.LogInformation("Retrieved {Count} projects with full details (includeArchived: {IncludeArchived})",
            projects.Count, includeArchived);

        return projects;
    }
}
