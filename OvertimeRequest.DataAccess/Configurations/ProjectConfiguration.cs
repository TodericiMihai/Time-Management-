using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.Projects;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for Project entity
/// </summary>
public class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> builder)
    {
        // Table name
        builder.ToTable("Projects");

        // Primary key
        builder.HasKey(p => p.Id);

        // Properties
        builder.Property(p => p.ProjectCode)
            .IsRequired()
            .HasMaxLength(ProjectCode);

        builder.Property(p => p.ProjectDescription)
            .IsRequired()
            .HasMaxLength(ProjectDescription);

        builder.Property(p => p.ProjectType)
            .HasMaxLength(ProjectType);

        builder.Property(p => p.Location)
            .HasMaxLength(Location);

        builder.Property(p => p.IsArchived)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(p => p.CreatedAt)
            .IsRequired();

        builder.Property(p => p.UpdatedAt)
            .IsRequired();

        // Unique index on ProjectCode
        builder.HasIndex(p => p.ProjectCode)
            .IsUnique()
            .HasDatabaseName("IX_Projects_ProjectCode");

        // Index for filtering active projects
        builder.HasIndex(p => new { p.IsArchived, p.StartDate, p.EndDate })
            .HasDatabaseName("IX_Projects_Active");

        // Index on ProjectManagerId for queries by manager
        builder.HasIndex(p => p.ProjectManagerId)
            .HasDatabaseName("IX_Projects_ProjectManagerId");

        // FK to Users (ProjectManager)
        builder.HasOne(p => p.ProjectManager)
            .WithMany()
            .HasForeignKey(p => p.ProjectManagerId)
            .OnDelete(DeleteBehavior.SetNull);

        // Ignore computed property - not mapped to database
        builder.Ignore(p => p.IsActive);
    }
}
