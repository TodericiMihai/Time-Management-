using OvertimeRequest.Api.DTOs.Reports;

namespace OvertimeRequest.Api.Services.Reports;

public interface IProjectsReportService
{
    Task<ProjectsReportResponseDto> GenerateReportAsync(
        ProjectsReportRequestDto request,
        CancellationToken cancellationToken = default);
}
