using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.DataAccess.Entities.Attendance;

/// <summary>
/// Represents a tablet attendance record — an employee signs in at shift start
/// and signs out at shift end with optional observations.
/// </summary>
public class TabletAttendance
{
    public int Id { get; set; }

    /// <summary>
    /// The employee who signed in
    /// </summary>
    public int UserId { get; set; }

    /// <summary>
    /// When the employee started their shift
    /// </summary>
    public DateTime StartTime { get; set; }

    /// <summary>
    /// When the employee ended their shift (null while still working)
    /// </summary>
    public DateTime? EndTime { get; set; }

    /// <summary>
    /// Optional observations entered at sign-out
    /// </summary>
    public string? Observations { get; set; }

    /// <summary>
    /// Mandatory motive when the employee signs in at a custom (non-current) time
    /// </summary>
    public string? SignInObservations { get; set; }

    /// <summary>
    /// Record creation timestamp
    /// </summary>
    public DateTime CreatedAt { get; set; }

    // Navigation
    public User User { get; set; } = null!;
}
