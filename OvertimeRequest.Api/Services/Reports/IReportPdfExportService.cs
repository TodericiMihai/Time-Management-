using OvertimeRequest.Api.DTOs.Reports;

namespace OvertimeRequest.Api.Services.Reports;

public interface IReportPdfExportService
{
    string ContentType { get; }
    string FileExtension { get; }
    Task<byte[]> ExportHoursWorkedReportAsync(HoursWorkedReportResponseDto report, CancellationToken cancellationToken = default);
    Task<byte[]> ExportOvertimeReportAsync(OvertimeReportResponseDto report, CancellationToken cancellationToken = default);
    Task<byte[]> ExportProjectsReportAsync(ProjectsReportResponseDto report, CancellationToken cancellationToken = default);
}
