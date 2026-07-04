using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.Projects;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for ProjectAssignment entity
/// </summary>
public class ProjectAssignmentConfiguration : IEntityTypeConfiguration<ProjectAssignment>
{
    public void Configure(EntityTypeBuilder<ProjectAssignment> builder)
    {
        // Table name
        builder.ToTable("ProjectAssignments");

        // Primary key
        builder.HasKey(pa => pa.Id);

        // Properties
        builder.Property(pa => pa.ProjectCode)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(pa => pa.UserId)
            .IsRequired();

        builder.Property(pa => pa.AssignedByUserId)
            .IsRequired();

        builder.Property(pa => pa.AssignedAt)
            .IsRequired();

        builder.Property(pa => pa.RemovedAt)
            .IsRequired(false);

        // Unique index on active assignments (ProjectCode + UserId where RemovedAt is null)
        // Note: PostgreSQL supports partial unique indexes
        builder.HasIndex(pa => new { pa.ProjectCode, pa.UserId })
            .HasDatabaseName("IX_ProjectAssignments_ProjectCode_UserId")
            .IsUnique()
            .HasFilter("\"RemovedAt\" IS NULL");

        // Index for querying by user
        builder.HasIndex(pa => pa.UserId)
            .HasDatabaseName("IX_ProjectAssignments_UserId");

        // Index for querying by project
        builder.HasIndex(pa => pa.ProjectCode)
            .HasDatabaseName("IX_ProjectAssignments_ProjectCode");

        // FK to Project (via ProjectCode)
        builder.HasOne(pa => pa.Project)
            .WithMany(p => p.Assignments)
            .HasForeignKey(pa => pa.ProjectCode)
            .HasPrincipalKey(p => p.ProjectCode)
            .OnDelete(DeleteBehavior.Restrict);

        // FK to User (the assigned user)
        builder.HasOne(pa => pa.User)
            .WithMany(u => u.ProjectAssignments)
            .HasForeignKey(pa => pa.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // FK to User (who assigned them)
        builder.HasOne(pa => pa.AssignedBy)
            .WithMany()
            .HasForeignKey(pa => pa.AssignedByUserId)
            .OnDelete(DeleteBehavior.Restrict);

        // Ignore computed property
        builder.Ignore(pa => pa.IsActive);
    }
}
