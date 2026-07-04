using System.ComponentModel.DataAnnotations;

namespace OvertimeRequest.Api.DTOs.Attendance;

/// <summary>
/// Response DTO for a tablet attendance record
/// </summary>
public class TabletAttendanceDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public string? Observations { get; set; }
    public string? SignInObservations { get; set; }
}

/// <summary>
/// DTO for signing in — optional custom start time.
/// When <see cref="CustomStartTime"/> is provided, <see cref="SignInObservations"/> is required.
/// </summary>
public class SignInDto
{
    /// <summary>
    /// If null, uses current time. Otherwise uses the provided time.
    /// </summary>
    public DateTime? CustomStartTime { get; set; }

    /// <summary>
    /// Motive for signing in at a custom time. Required when CustomStartTime is set.
    /// </summary>
    [StringLength(2000)]
    public string? SignInObservations { get; set; }
}

/// <summary>
/// DTO for signing out — completing an attendance record
/// </summary>
public class SignOutDto
{
    [StringLength(2000)]
    public string? Observations { get; set; }
    /// <summary>
    /// If null, uses current time. Otherwise uses the provided time.
    /// </summary>
    public DateTime? CustomEndTime { get; set; }
}

/// <summary>
/// DTO representing an employee's current attendance status
/// </summary>
public class EmployeeAttendanceStatusDto
{
    public int UserId { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    /// <summary>
    /// True if the employee has an open attendance record (signed in, not yet signed out)
    /// </summary>
    public bool IsSignedIn { get; set; }
    /// <summary>
    /// The open attendance record ID, if signed in
    /// </summary>
    public int? ActiveAttendanceId { get; set; }
    /// <summary>
    /// When they signed in (null if not signed in)
    /// </summary>
    public DateTime? SignedInAt { get; set; }
}
