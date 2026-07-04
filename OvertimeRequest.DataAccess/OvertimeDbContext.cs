using Microsoft.EntityFrameworkCore;
using OvertimeRequest.DataAccess.Entities.Attendance;
using OvertimeRequest.DataAccess.Entities.Projects;
using OvertimeRequest.DataAccess.Entities.Requests;
using OvertimeRequest.DataAccess.Entities.Users;
using OvertimeRequest.DataAccess.Entities.TimeTracking;

namespace OvertimeRequest.DataAccess;

/// <summary>
/// Database context for the Overtime Request management system
/// Uses PostgreSQL and Entity Framework Core Code First approach
/// </summary>
public class OvertimeDbContext : DbContext
{
    /// <summary>
    /// Users table - SSO shadow identities from Entra ID
    /// </summary>
    public DbSet<User> Users { get; set; }

    /// <summary>
    /// Projects table - project management
    /// </summary>
    public DbSet<Project> Projects { get; set; }

    /// <summary>
    /// ReportingLines table - organizational hierarchy
    /// </summary>
    public DbSet<ReportingLine> ReportingLines { get; set; }

    /// <summary>
    /// OvertimeRequests table - core overtime requests
    /// </summary>
    public DbSet<Entities.Requests.OvertimeRequest> OvertimeRequests { get; set; }

    /// <summary>
    /// OvertimeRequestHistory table - immutable audit log
    /// </summary>
    public DbSet<OvertimeRequestHistory> OvertimeRequestHistory { get; set; }

    /// <summary>
    /// Tasks table - time tracking tasks
    /// </summary>
    public DbSet<Entities.TimeTracking.Task> Tasks { get; set; }

    /// <summary>
    /// TimeEntries table - daily time entries for tasks
    /// </summary>
    public DbSet<TimeEntry> TimeEntries { get; set; }

    /// <summary>
    /// ProjectAssignments table - user assignments to projects for time tracking
    /// </summary>
    public DbSet<ProjectAssignment> ProjectAssignments { get; set; }

    /// <summary>
    /// TabletAttendances table - employee sign-in/sign-out records from tablet kiosk
    /// </summary>
    public DbSet<TabletAttendance> TabletAttendances { get; set; }

    /// <summary>
    /// Constructor for dependency injection
    /// </summary>
    /// <param name="options">DbContext options configured with PostgreSQL connection</param>
    public OvertimeDbContext(DbContextOptions<OvertimeDbContext> options)
        : base(options)
    {
    }

    /// <summary>
    /// Configures the model using Fluent API configurations
    /// </summary>
    /// <param name="modelBuilder">Model builder for entity configuration</param>
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Apply all entity configurations from the Configurations folder
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(OvertimeDbContext).Assembly);
    }

    /// <summary>
    /// Saves changes with automatic timestamp management
    /// </summary>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Number of rows affected</returns>
    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        // Auto-set LastUpdatedAt for OvertimeRequests
        var overtimeRequestEntries = ChangeTracker.Entries<Entities.Requests.OvertimeRequest>()
            .Where(e => e.State == EntityState.Added || e.State == EntityState.Modified);

        foreach (var entry in overtimeRequestEntries)
        {
            entry.Entity.LastUpdatedAt = DateTime.UtcNow;

            if (entry.State == EntityState.Added && entry.Entity.RequestedAt == default)
            {
                entry.Entity.RequestedAt = DateTime.UtcNow;
            }
        }

        // Auto-set CreatedAt for OvertimeRequestHistory
        var historyEntries = ChangeTracker.Entries<OvertimeRequestHistory>()
            .Where(e => e.State == EntityState.Added);

        foreach (var entry in historyEntries)
        {
            if (entry.Entity.CreatedAt == default)
            {
                entry.Entity.CreatedAt = DateTime.UtcNow;
            }
        }

        // Auto-set timestamps for Tasks
        var taskEntries = ChangeTracker.Entries<Entities.TimeTracking.Task>()
            .Where(e => e.State == EntityState.Added || e.State == EntityState.Modified);

        foreach (var entry in taskEntries)
        {
            entry.Entity.UpdatedAt = DateTime.UtcNow;

            if (entry.State == EntityState.Added && entry.Entity.CreatedAt == default)
            {
                entry.Entity.CreatedAt = DateTime.UtcNow;
            }
        }

        // Auto-set timestamps for TimeEntries
        var timeEntryEntries = ChangeTracker.Entries<TimeEntry>()
            .Where(e => e.State == EntityState.Added || e.State == EntityState.Modified);

        foreach (var entry in timeEntryEntries)
        {
            entry.Entity.UpdatedAt = DateTime.UtcNow;

            if (entry.State == EntityState.Added && entry.Entity.CreatedAt == default)
            {
                entry.Entity.CreatedAt = DateTime.UtcNow;
            }
        }

        // Auto-set timestamps for Projects
        var projectEntries = ChangeTracker.Entries<Project>()
            .Where(e => e.State == EntityState.Added || e.State == EntityState.Modified);

        foreach (var entry in projectEntries)
        {
            entry.Entity.UpdatedAt = DateTime.UtcNow;

            if (entry.State == EntityState.Added && entry.Entity.CreatedAt == default)
            {
                entry.Entity.CreatedAt = DateTime.UtcNow;
            }
        }

        // Auto-set CreatedAt for TabletAttendances
        var attendanceEntries = ChangeTracker.Entries<TabletAttendance>()
            .Where(e => e.State == EntityState.Added);

        foreach (var entry in attendanceEntries)
        {
            if (entry.Entity.CreatedAt == default)
            {
                entry.Entity.CreatedAt = DateTime.UtcNow;
            }
        }

        // Auto-set timestamps for ProjectAssignments
        var projectAssignmentEntries = ChangeTracker.Entries<ProjectAssignment>()
            .Where(e => e.State == EntityState.Added);

        foreach (var entry in projectAssignmentEntries)
        {
            if (entry.Entity.AssignedAt == default)
            {
                entry.Entity.AssignedAt = DateTime.UtcNow;
            }
        }

        return await base.SaveChangesAsync(cancellationToken);
    }
}
