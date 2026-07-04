using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.Users;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for User entity
/// </summary>
public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        // Table name
        builder.ToTable("Users");

        // Primary key
        builder.HasKey(u => u.Id);

        // Properties
        builder.Property(u => u.EntraObjectId)
            .HasMaxLength(EntraObjectId);

        builder.Property(u => u.UPN)
            .IsRequired()
            .HasMaxLength(Upn);

        builder.Property(u => u.DisplayName)
            .IsRequired()
            .HasMaxLength(DisplayName);

        builder.Property(u => u.Role)
            .IsRequired()
            .HasConversion<string>() // Store enum as string in database
            .HasMaxLength(20);

        builder.Property(u => u.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(u => u.LastSyncedEntraRole)
            .HasConversion<string>()
            .HasMaxLength(20);

        builder.Property(u => u.CanAccessStatistics)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(u => u.CanFinalApproveOvertime)
            .IsRequired()
            .HasDefaultValue(false);

        // Unique constraints
        // Partial unique index - allows multiple NULL values but ensures non-NULL values are unique
        builder.HasIndex(u => u.EntraObjectId)
            .IsUnique()
            .HasDatabaseName("IX_Users_EntraObjectId")
            .HasFilter("\"EntraObjectId\" IS NOT NULL"); // PostgreSQL syntax for partial index

        builder.HasIndex(u => u.UPN)
            .IsUnique()
            .HasDatabaseName("IX_Users_UPN");

        // Relationships - OvertimeRequests as Requester
        builder.HasMany(u => u.OvertimeRequests)
            .WithOne(r => r.Requester)
            .HasForeignKey(r => r.RequesterId)
            .OnDelete(DeleteBehavior.Restrict);

        // Relationships - OvertimeRequests as PM
        builder.HasMany(u => u.OvertimeRequestsAsPM)
            .WithOne(r => r.PM)
            .HasForeignKey(r => r.PMId)
            .OnDelete(DeleteBehavior.Restrict);

        // Relationships - OvertimeRequests as GM
        builder.HasMany(u => u.OvertimeRequestsAsGM)
            .WithOne(r => r.GM)
            .HasForeignKey(r => r.GMId)
            .OnDelete(DeleteBehavior.Restrict);

        // Relationships - ReportingLines as Reporter
        builder.HasMany(u => u.ReportingLinesAsReporter)
            .WithOne(rl => rl.Reporter)
            .HasForeignKey(rl => rl.ReporterId)
            .OnDelete(DeleteBehavior.Restrict);

        // Relationships - ReportingLines as Manager
        builder.HasMany(u => u.ReportingLinesAsManager)
            .WithOne(rl => rl.Manager)
            .HasForeignKey(rl => rl.ManagerId)
            .OnDelete(DeleteBehavior.Restrict);

        // Relationships - History entries
        builder.HasMany(u => u.HistoryEntries)
            .WithOne(h => h.Actor)
            .HasForeignKey(h => h.ActorUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
