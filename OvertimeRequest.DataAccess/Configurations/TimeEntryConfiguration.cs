using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.TimeTracking;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for TimeEntry entity
/// </summary>
public class TimeEntryConfiguration : IEntityTypeConfiguration<TimeEntry>
{
    public void Configure(EntityTypeBuilder<TimeEntry> builder)
    {
        builder.ToTable("TimeEntries");

        builder.HasKey(te => te.Id);

        // Indexes for efficient queries
        builder.HasIndex(te => te.TaskId);
        builder.HasIndex(te => te.UserId);
        builder.HasIndex(te => te.Date);
        builder.HasIndex(te => new { te.UserId, te.Date });
        builder.HasIndex(te => new { te.TaskId, te.Date }); // Multiple entries per task per day allowed

        // Relationships
        builder.HasOne(te => te.Task)
            .WithMany(t => t.TimeEntries)
            .HasForeignKey(te => te.TaskId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(te => te.User)
            .WithMany()
            .HasForeignKey(te => te.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Constraints
        builder.Property(te => te.Hours).HasPrecision(6, 2);
        builder.Property(te => te.Notes).HasMaxLength(Notes);
    }
}
