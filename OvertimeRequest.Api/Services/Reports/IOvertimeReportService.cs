using OvertimeRequest.Api.DTOs.Reports;

namespace OvertimeRequest.Api.Services.Reports;

public interface IOvertimeReportService
{
    Task<OvertimeReportResponseDto> GenerateReportAsync(
        OvertimeReportRequestDto request,
        CancellationToken cancellationToken = default);
}
