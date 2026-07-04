using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for ReportingLine entity
/// </summary>
public class ReportingLineConfiguration : IEntityTypeConfiguration<ReportingLine>
{
    public void Configure(EntityTypeBuilder<ReportingLine> builder)
    {
        // Table name
        builder.ToTable("ReportingLines");

        // Primary key
        builder.HasKey(rl => rl.Id);

        // Properties
        builder.Property(rl => rl.ReporterId)
            .IsRequired();

        builder.Property(rl => rl.ManagerId)
            .IsRequired();

        builder.Property(rl => rl.ManagerRole)
            .IsRequired()
            .HasConversion<string>() // Store enum as string in database
            .HasMaxLength(10);

        builder.Property(rl => rl.ProjectId)
            .IsRequired()
            .HasMaxLength(50);

        // Composite index for efficient reporter + project lookups
        // Used when finding who manages a specific user on a specific project
        builder.HasIndex(rl => new { rl.ReporterId, rl.ProjectId })
            .HasDatabaseName("IX_ReportingLines_ReporterId_ProjectId");

        // Composite index for efficient manager + project lookups
        // Used when finding all subordinates of a manager on a specific project
        builder.HasIndex(rl => new { rl.ManagerId, rl.ProjectId })
            .HasDatabaseName("IX_ReportingLines_ManagerId_ProjectId");

        // Unique constraint - one user can have only one manager per role type per project
        // Prevents duplicate assignments like: Alice -> Bob (PM) on Project-X twice
        builder.HasIndex(rl => new { rl.ReporterId, rl.ProjectId, rl.ManagerRole })
            .IsUnique()
            .HasDatabaseName("IX_ReportingLines_ReporterId_ProjectId_ManagerRole");

        // Relationships configured in UserConfiguration
        // (Reporter and Manager navigation properties)

        // Optional FK to Projects - allows navigation from ReportingLine to Project
        // Note: ProjectId is stored as string (ProjectCode), so we use HasPrincipalKey
        builder.HasOne(rl => rl.Project)
            .WithMany(p => p.ReportingLines)
            .HasForeignKey(rl => rl.ProjectId)
            .HasPrincipalKey(p => p.ProjectCode)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
