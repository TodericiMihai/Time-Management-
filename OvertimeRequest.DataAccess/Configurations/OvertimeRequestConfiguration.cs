using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for OvertimeRequest entity
/// </summary>
public class OvertimeRequestConfiguration : IEntityTypeConfiguration<Entities.Requests.OvertimeRequest>
{
    public void Configure(EntityTypeBuilder<Entities.Requests.OvertimeRequest> builder)
    {
        // Table name
        builder.ToTable("OvertimeRequests");

        // Primary key
        builder.HasKey(r => r.Id);

        // Properties
        builder.Property(r => r.RequesterId)
            .IsRequired();

        builder.Property(r => r.ProjectId)
            .IsRequired()
            .HasMaxLength(ProjectId);

        builder.Property(r => r.ProjectName)
            .IsRequired()
            .HasMaxLength(ProjectName);

        builder.Property(r => r.UserReason)
            .IsRequired()
            .HasMaxLength(UserReason);

        builder.Property(r => r.EstimatedHours)
            .IsRequired()
            .HasPrecision(10, 2);

        builder.Property(r => r.ActualHours)
            .HasPrecision(10, 2);

        builder.Property(r => r.RequestedAt)
            .IsRequired()
            .HasColumnType("timestamp with time zone");

        builder.Property(r => r.PMDecisionAt)
            .HasColumnType("timestamp with time zone");

        builder.Property(r => r.GMDecisionAt)
            .HasColumnType("timestamp with time zone");

        builder.Property(r => r.PMReason)
            .HasMaxLength(PMReason);

        builder.Property(r => r.GMReason)
            .HasMaxLength(GMReason);

        builder.Property(r => r.Status)
            .IsRequired()
            .HasConversion<string>() // Store enum as string
            .HasMaxLength(20);

        builder.Property(r => r.Version)
            .IsRequired()
            .HasDefaultValue(1)
            .IsConcurrencyToken(); // Optimistic concurrency control

        builder.Property(r => r.LastUpdatedAt)
            .IsRequired()
            .HasColumnType("timestamp with time zone");

        // Indexes
        builder.HasIndex(r => r.Status)
            .HasDatabaseName("IX_OvertimeRequests_Status");

        builder.HasIndex(r => new { r.RequesterId, r.RequestedAt })
            .HasDatabaseName("IX_OvertimeRequests_Requester");

        builder.HasIndex(r => r.ProjectId)
            .HasDatabaseName("IX_OvertimeRequests_Project");

        // Check constraints for PostgreSQL
        builder.HasCheckConstraint("CK_OvertimeRequests_EstimatedHours", "\"EstimatedHours\" >= 0");
        builder.HasCheckConstraint("CK_OvertimeRequests_ActualHours", "\"ActualHours\" IS NULL OR \"ActualHours\" >= 0");

        // Relationships configured in UserConfiguration
        // (Requester, PM, and GM navigation properties)

        // History entries relationship
        builder.HasMany(r => r.History)
            .WithOne(h => h.Request)
            .HasForeignKey(h => h.RequestId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
