using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.TimeTracking;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;
using TaskEntity = OvertimeRequest.DataAccess.Entities.TimeTracking.Task;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for Task entity
/// </summary>
public class TaskConfiguration : IEntityTypeConfiguration<TaskEntity>
{
    public void Configure(EntityTypeBuilder<TaskEntity> builder)
    {
        builder.ToTable("Tasks");

        builder.HasKey(t => t.Id);

        // Indexes for efficient queries
        builder.HasIndex(t => t.UserId);
        builder.HasIndex(t => t.ProjectId);
        builder.HasIndex(t => new { t.UserId, t.ProjectId });
        builder.HasIndex(t => t.IsArchived);
        builder.HasIndex(t => new { t.UserId, t.IsArchived });
        builder.HasIndex(t => t.Status);
        builder.HasIndex(t => t.Priority);
        builder.HasIndex(t => new { t.UserId, t.Status });
        builder.HasIndex(t => new { t.UserId, t.Priority });
        builder.HasIndex(t => new { t.Status, t.Priority });

        // Relationships
        builder.HasOne(t => t.User)
            .WithMany()
            .HasForeignKey(t => t.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(t => t.TimeEntries)
            .WithOne(te => te.Task)
            .HasForeignKey(te => te.TaskId)
            .OnDelete(DeleteBehavior.Cascade);

        // Constraints
        builder.Property(t => t.TaskName).IsRequired().HasMaxLength(TaskName);
        builder.Property(t => t.ProjectId).IsRequired().HasMaxLength(ProjectId);
        builder.Property(t => t.ProjectName).IsRequired().HasMaxLength(ProjectName);
        builder.Property(t => t.Description).HasMaxLength(TaskDescription);
        builder.Property(t => t.EstimatedHours).HasPrecision(8, 2);
        builder.Property(t => t.ActualHours).HasPrecision(8, 2);

        // Status and Priority configuration
        builder.Property(t => t.Status)
            .HasConversion<int>()
            .HasDefaultValue(Entities.TimeTracking.TaskStatus.ToDo);

        builder.Property(t => t.Priority)
            .HasConversion<int>()
            .HasDefaultValue(TaskPriority.Low);
    }
}
