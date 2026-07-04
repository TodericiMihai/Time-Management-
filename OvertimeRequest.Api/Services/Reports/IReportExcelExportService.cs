using OvertimeRequest.Api.DTOs.Attendance;
using OvertimeRequest.Api.DTOs.Reports;
using OvertimeRequest.Api.Services.Interfaces;

namespace OvertimeRequest.Api.Services.Reports;

public interface IReportExcelExportService
{
    string ContentType { get; }
    string FileExtension { get; }
    Task<byte[]> ExportHoursWorkedReportAsync(HoursWorkedReportResponseDto report, List<EmployeeDailyHoursDto> dailyBreakdown, Dictionary<int, Dictionary<DateTime, decimal>>? attendanceHours = null, Dictionary<int, Dictionary<DateTime, DailyAttendanceObservations>>? attendanceObservations = null, Dictionary<int, List<TabletAttendanceDto>>? attendanceRecordsByUser = null, CancellationToken cancellationToken = default);
    Task<byte[]> ExportOvertimeReportAsync(OvertimeReportResponseDto report, CancellationToken cancellationToken = default);
    Task<byte[]> ExportProjectsReportAsync(ProjectsReportResponseDto report, CancellationToken cancellationToken = default);
}
