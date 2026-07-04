using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OvertimeRequest.Api.DTOs.Reports;
using OvertimeRequest.Api.DTOs.Users;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.Api.Services.Reports;

namespace OvertimeRequest.Api.Controllers;

/// <summary>
/// Controller for GM reports and statistics
/// </summary>
[ApiController]
[Route("api/gm/reports")]
[Authorize(Policy = "CanAccessStatistics")]
public class GMReportsController : ControllerBase
{
    private readonly IHoursWorkedReportService _reportService;
    private readonly IOvertimeReportService _overtimeReportService;
    private readonly IProjectsReportService _projectsReportService;
    private readonly IReportExcelExportService _excelExportService;
    private readonly IReportPdfExportService _pdfExportService;
    private readonly IUserService _userService;
    private readonly ITabletAttendanceService _attendanceService;
    private readonly ILogger<GMReportsController> _logger;

    public GMReportsController(
        IHoursWorkedReportService reportService,
        IOvertimeReportService overtimeReportService,
        IProjectsReportService projectsReportService,
        IReportExcelExportService excelExportService,
        IReportPdfExportService pdfExportService,
        IUserService userService,
        ITabletAttendanceService attendanceService,
        ILogger<GMReportsController> logger)
    {
        _reportService = reportService;
        _overtimeReportService = overtimeReportService;
        _projectsReportService = projectsReportService;
        _excelExportService = excelExportService;
        _pdfExportService = pdfExportService;
        _userService = userService;
        _attendanceService = attendanceService;
        _logger = logger;
    }

    /// <summary>
    /// Get all users for report filtering (GM/Admin only)
    /// </summary>
    /// <returns>List of users for filter dropdowns</returns>
    [HttpGet("users")]
    [ProducesResponseType(typeof(List<UserResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<List<UserResponseDto>>> GetUsersForReports()
    {
        var users = await _userService.GetAllAsync();
        return Ok(users);
    }

    /// <summary>
    /// Generate hours worked report with filtering options
    /// </summary>
    /// <param name="request">Report request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Hours worked report with summary, entries, and chart data</returns>
    [HttpGet("hours-worked")]
    [ProducesResponseType(typeof(HoursWorkedReportResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<HoursWorkedReportResponseDto>> GetHoursWorkedReport(
        [FromQuery] HoursWorkedReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _reportService.GenerateReportAsync(request, cancellationToken);

            // Attach tablet attendance summary
            var attendanceHours = await _attendanceService.GetDailyAttendanceHoursAsync(request.StartDate, request.EndDate);
            var userNames = report.Entries
                .GroupBy(e => e.UserId)
                .ToDictionary(g => g.Key, g => g.First().UserName);

            report.AttendanceSummary = attendanceHours
                .Select(kvp => new UserAttendanceHoursDto
                {
                    UserId = kvp.Key,
                    UserName = userNames.GetValueOrDefault(kvp.Key, ""),
                    TotalHours = kvp.Value.Values.Sum()
                })
                .Where(a => a.TotalHours > 0)
                .OrderBy(a => a.UserName)
                .ToList();

            return Ok(report);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating hours worked report");
            return StatusCode(500, new { message = "An error occurred while generating the report" });
        }
    }

    /// <summary>
    /// Export hours worked report to Excel format
    /// </summary>
    /// <param name="request">Report request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>Excel file download</returns>
    [HttpGet("hours-worked/export/excel")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ExportHoursWorkedExcel(
        [FromQuery] HoursWorkedReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _reportService.GenerateReportAsync(request, cancellationToken);
            var dailyBreakdown = await _reportService.GetDailyBreakdownAsync(request, cancellationToken);
            var attendanceHours = await _attendanceService.GetDailyAttendanceHoursAsync(request.StartDate, request.EndDate);
            var attendanceObservations = await _attendanceService.GetDailyAttendanceObservationsAsync(request.StartDate, request.EndDate);
            var attendanceRecords = await _attendanceService.GetAttendanceRecordsAsync(request.StartDate, request.EndDate);
            var attendanceRecordsByUser = attendanceRecords
                .GroupBy(r => r.UserId)
                .ToDictionary(g => g.Key, g => g.OrderBy(r => r.StartTime).ToList());
            var bytes = await _excelExportService.ExportHoursWorkedReportAsync(report, dailyBreakdown, attendanceHours, attendanceObservations, attendanceRecordsByUser, cancellationToken);

            var fileName = $"HoursWorked_{request.StartDate:yyyyMMdd}_{request.EndDate:yyyyMMdd}{_excelExportService.FileExtension}";
            return File(bytes, _excelExportService.ContentType, fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting hours worked report to Excel");
            return StatusCode(500, new { message = "An error occurred while exporting the report" });
        }
    }

    /// <summary>
    /// Export hours worked report to PDF format
    /// </summary>
    /// <param name="request">Report request parameters</param>
    /// <param name="cancellationToken">Cancellation token</param>
    /// <returns>PDF file download</returns>
    [HttpGet("hours-worked/export/pdf")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ExportHoursWorkedPdf(
        [FromQuery] HoursWorkedReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _reportService.GenerateReportAsync(request, cancellationToken);
            var bytes = await _pdfExportService.ExportHoursWorkedReportAsync(report, cancellationToken);

            var fileName = $"HoursWorked_{request.StartDate:yyyyMMdd}_{request.EndDate:yyyyMMdd}{_pdfExportService.FileExtension}";
            return File(bytes, _pdfExportService.ContentType, fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting hours worked report to PDF");
            return StatusCode(500, new { message = "An error occurred while exporting the report" });
        }
    }

    // ==================== Overtime Report ====================

    /// <summary>
    /// Generate overtime report with filtering options
    /// </summary>
    [HttpGet("overtime")]
    [ProducesResponseType(typeof(OvertimeReportResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<OvertimeReportResponseDto>> GetOvertimeReport(
        [FromQuery] OvertimeReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _overtimeReportService.GenerateReportAsync(request, cancellationToken);
            return Ok(report);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating overtime report");
            return StatusCode(500, new { message = "An error occurred while generating the report" });
        }
    }

    /// <summary>
    /// Export overtime report to Excel format
    /// </summary>
    [HttpGet("overtime/export/excel")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ExportOvertimeExcel(
        [FromQuery] OvertimeReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _overtimeReportService.GenerateReportAsync(request, cancellationToken);
            var bytes = await _excelExportService.ExportOvertimeReportAsync(report, cancellationToken);

            var fileName = $"OvertimeReport_{request.StartDate:yyyyMMdd}_{request.EndDate:yyyyMMdd}{_excelExportService.FileExtension}";
            return File(bytes, _excelExportService.ContentType, fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting overtime report to Excel");
            return StatusCode(500, new { message = "An error occurred while exporting the report" });
        }
    }

    /// <summary>
    /// Export overtime report to PDF format
    /// </summary>
    [HttpGet("overtime/export/pdf")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ExportOvertimePdf(
        [FromQuery] OvertimeReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _overtimeReportService.GenerateReportAsync(request, cancellationToken);
            var bytes = await _pdfExportService.ExportOvertimeReportAsync(report, cancellationToken);

            var fileName = $"OvertimeReport_{request.StartDate:yyyyMMdd}_{request.EndDate:yyyyMMdd}{_pdfExportService.FileExtension}";
            return File(bytes, _pdfExportService.ContentType, fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting overtime report to PDF");
            return StatusCode(500, new { message = "An error occurred while exporting the report" });
        }
    }

    // ==================== Projects Report ====================

    /// <summary>
    /// Generate projects report with filtering options
    /// </summary>
    [HttpGet("projects")]
    [ProducesResponseType(typeof(ProjectsReportResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ProjectsReportResponseDto>> GetProjectsReport(
        [FromQuery] ProjectsReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _projectsReportService.GenerateReportAsync(request, cancellationToken);
            return Ok(report);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating projects report");
            return StatusCode(500, new { message = "An error occurred while generating the report" });
        }
    }

    /// <summary>
    /// Export projects report to Excel format
    /// </summary>
    [HttpGet("projects/export/excel")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ExportProjectsExcel(
        [FromQuery] ProjectsReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _projectsReportService.GenerateReportAsync(request, cancellationToken);
            var bytes = await _excelExportService.ExportProjectsReportAsync(report, cancellationToken);

            var fileName = $"ProjectsReport_{request.StartDate:yyyyMMdd}_{request.EndDate:yyyyMMdd}{_excelExportService.FileExtension}";
            return File(bytes, _excelExportService.ContentType, fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting projects report to Excel");
            return StatusCode(500, new { message = "An error occurred while exporting the report" });
        }
    }

    /// <summary>
    /// Export projects report to PDF format
    /// </summary>
    [HttpGet("projects/export/pdf")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ExportProjectsPdf(
        [FromQuery] ProjectsReportRequestDto request,
        CancellationToken cancellationToken)
    {
        var validationError = ValidateReportRequest(request.StartDate, request.EndDate, request.Period);
        if (validationError != null) return validationError;

        try
        {
            var report = await _projectsReportService.GenerateReportAsync(request, cancellationToken);
            var bytes = await _pdfExportService.ExportProjectsReportAsync(report, cancellationToken);

            var fileName = $"ProjectsReport_{request.StartDate:yyyyMMdd}_{request.EndDate:yyyyMMdd}{_pdfExportService.FileExtension}";
            return File(bytes, _pdfExportService.ContentType, fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting projects report to PDF");
            return StatusCode(500, new { message = "An error occurred while exporting the report" });
        }
    }

    // ==================== Shared Validation ====================

    private static readonly string[] ValidPeriods = ["day", "week", "month", "year"];

    private ActionResult? ValidateReportRequest(DateTime startDate, DateTime endDate, string? period)
    {
        if (startDate > endDate)
        {
            return BadRequest(new { message = "Start date must be before or equal to end date" });
        }

        if (string.IsNullOrEmpty(period) || !ValidPeriods.Contains(period.ToLower()))
        {
            return BadRequest(new { message = $"Invalid period. Must be one of: {string.Join(", ", ValidPeriods)}" });
        }

        return null;
    }
}
