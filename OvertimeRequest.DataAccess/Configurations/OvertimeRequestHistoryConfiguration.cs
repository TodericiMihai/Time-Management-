using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.Requests;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for OvertimeRequestHistory entity
/// </summary>
public class OvertimeRequestHistoryConfiguration : IEntityTypeConfiguration<OvertimeRequestHistory>
{
    public void Configure(EntityTypeBuilder<OvertimeRequestHistory> builder)
    {
        // Table name
        builder.ToTable("OvertimeRequestHistory");

        // Primary key
        builder.HasKey(h => h.Id);

        // Properties
        builder.Property(h => h.RequestId)
            .IsRequired();

        builder.Property(h => h.ActorUserId)
            .IsRequired();

        builder.Property(h => h.EventType)
            .IsRequired()
            .HasConversion<string>() // Store enum as string
            .HasMaxLength(50);

        builder.Property(h => h.FromStatus)
            .HasConversion<string>() // Store enum as string
            .HasMaxLength(20);

        builder.Property(h => h.ToStatus)
            .HasConversion<string>() // Store enum as string
            .HasMaxLength(20);

        builder.Property(h => h.SnapshotJson)
            .IsRequired()
            .HasColumnType("jsonb"); // PostgreSQL JSONB for efficient querying

        builder.Property(h => h.Reason)
            .HasMaxLength(2000);

        builder.Property(h => h.CreatedAt)
            .IsRequired()
            .HasColumnType("timestamp with time zone");

        // Index for efficient request history lookups
        builder.HasIndex(h => new { h.RequestId, h.CreatedAt })
            .HasDatabaseName("IX_OvertimeRequestHistory_Request");

        // Relationships configured in OvertimeRequestConfiguration and UserConfiguration
        // (Request and Actor navigation properties)
    }
}
