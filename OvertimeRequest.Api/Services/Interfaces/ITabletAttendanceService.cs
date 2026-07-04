using OvertimeRequest.Api.DTOs.Attendance;

namespace OvertimeRequest.Api.Services.Interfaces;

public interface ITabletAttendanceService
{
    /// <summary>
    /// Get all employees with their current sign-in status
    /// </summary>
    Task<List<EmployeeAttendanceStatusDto>> GetAllEmployeeStatusesAsync();

    /// <summary>
    /// Sign in an employee (create a new attendance record)
    /// </summary>
    Task<TabletAttendanceDto> SignInAsync(int userId, SignInDto dto);

    /// <summary>
    /// Sign out an employee (close the open attendance record)
    /// </summary>
    Task<TabletAttendanceDto> SignOutAsync(int attendanceId, SignOutDto dto);

    /// <summary>
    /// Get attendance records for a specific date range
    /// </summary>
    Task<List<TabletAttendanceDto>> GetAttendanceRecordsAsync(DateTime from, DateTime to);

    /// <summary>
    /// Get daily attendance hours (sign-out minus sign-in) per employee for a date range.
    /// Used by the Excel report to fill the Attendance column.
    /// </summary>
    Task<Dictionary<int, Dictionary<DateTime, decimal>>> GetDailyAttendanceHoursAsync(DateTime startDate, DateTime endDate);

    /// <summary>
    /// Get daily sign-in and sign-out observations per employee for a date range.
    /// Multiple records on the same day are joined with " | ".
    /// Used by the Excel report to surface the motives/observations captured on the tablet.
    /// </summary>
    Task<Dictionary<int, Dictionary<DateTime, DailyAttendanceObservations>>> GetDailyAttendanceObservationsAsync(DateTime startDate, DateTime endDate);
}

/// <summary>
/// Sign-in / sign-out text captured on a single day for one employee.
/// </summary>
public class DailyAttendanceObservations
{
    public string? SignInObservations { get; set; }
    public string? SignOutObservations { get; set; }
}
