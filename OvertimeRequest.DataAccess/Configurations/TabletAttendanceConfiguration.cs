using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using OvertimeRequest.DataAccess.Entities.Attendance;

namespace OvertimeRequest.DataAccess.Configurations;

/// <summary>
/// Entity Framework configuration for TabletAttendance entity
/// </summary>
public class TabletAttendanceConfiguration : IEntityTypeConfiguration<TabletAttendance>
{
    public void Configure(EntityTypeBuilder<TabletAttendance> builder)
    {
        builder.ToTable("TabletAttendances");

        builder.HasKey(a => a.Id);

        builder.Property(a => a.UserId)
            .IsRequired();

        builder.Property(a => a.StartTime)
            .IsRequired();

        builder.Property(a => a.Observations)
            .HasMaxLength(2000);

        builder.Property(a => a.SignInObservations)
            .HasMaxLength(2000);

        builder.Property(a => a.CreatedAt)
            .IsRequired();

        // Index for querying by user and date
        builder.HasIndex(a => new { a.UserId, a.StartTime })
            .HasDatabaseName("IX_TabletAttendances_UserId_StartTime");

        // Relationship to User
        builder.HasOne(a => a.User)
            .WithMany()
            .HasForeignKey(a => a.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
