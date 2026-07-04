using OvertimeRequest.Api.DTOs.Reports;

namespace OvertimeRequest.Api.Services.Reports;

public interface IHoursWorkedReportService
{
    Task<HoursWorkedReportResponseDto> GenerateReportAsync(
        HoursWorkedReportRequestDto request,
        CancellationToken cancellationToken = default);

    Task<List<EmployeeDailyHoursDto>> GetDailyBreakdownAsync(
        HoursWorkedReportRequestDto request,
        CancellationToken cancellationToken = default);
}
