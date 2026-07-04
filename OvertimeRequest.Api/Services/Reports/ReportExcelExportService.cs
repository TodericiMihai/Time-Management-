using System.Linq;
using ClosedXML.Excel;
using OvertimeRequest.Api.Common;
using OvertimeRequest.Api.DTOs.Attendance;
using OvertimeRequest.Api.DTOs.Reports;
using OvertimeRequest.Api.Services.Interfaces;

namespace OvertimeRequest.Api.Services.Reports;

/// <summary>
/// Service for exporting reports to Excel format using ClosedXML
/// </summary>
public class ReportExcelExportService : IReportExcelExportService
{
    private const string PrimaryColor = "#FF005E";

    private readonly ILogger<ReportExcelExportService> _logger;

    public ReportExcelExportService(ILogger<ReportExcelExportService> logger)
    {
        _logger = logger;
    }

    public string ContentType => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    public string FileExtension => ".xlsx";

    public Task<byte[]> ExportHoursWorkedReportAsync(
        HoursWorkedReportResponseDto report,
        List<EmployeeDailyHoursDto> dailyBreakdown,
        Dictionary<int, Dictionary<DateTime, decimal>>? attendanceHours = null,
        Dictionary<int, Dictionary<DateTime, DailyAttendanceObservations>>? attendanceObservations = null,
        Dictionary<int, List<TabletAttendanceDto>>? attendanceRecordsByUser = null,
        CancellationToken cancellationToken = default)
    {
        const int subColsPerDate = 4; // Time Manager, Attendance, Clock-in Obs, Clock-out Obs
        using var workbook = new XLWorkbook();
        var usedSheetNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Summary sheet
        var summarySheet = workbook.Worksheets.Add("Sumar");
        usedSheetNames.Add("Sumar");
        BuildSummarySheet(summarySheet, report);

        // Group entries by employee — each employee appears once on main sheet
        var employeeGroups = report.Entries
            .GroupBy(e => e.UserId)
            .Select(g =>
            {
                var first = g.First();
                return new
                {
                    UserId = g.Key,
                    first.UserName,
                    first.UserRole,
                    first.IsActive,
                    Entries = g.ToList(),
                    TotalHours = g.Sum(e => e.TotalHours),
                    ProjectCount = g.Select(e => e.ProjectId).Distinct().Count()
                };
            })
            .OrderBy(e => e.UserName)
            .ToList();

        // Build daily lookup: userId -> date -> totalHours
        var dailyLookup = dailyBreakdown
            .GroupBy(d => d.UserId)
            .ToDictionary(
                g => g.Key,
                g => g.ToDictionary(d => d.Date.Date, d => d.TotalHours));

        // Generate date columns from report range
        var dates = new List<DateTime>();
        for (var d = report.StartDate.Date; d <= report.EndDate.Date; d = d.AddDays(1))
        {
            dates.Add(d);
        }

        // Main data sheet — one row per employee
        var dataSheet = workbook.Worksheets.Add("Ore Lucrate");
        usedSheetNames.Add("Ore Lucrate");

        // Fixed columns: Employee, Role, Status, Projects, Total TM Hours, Total Tablet Attendance
        var fixedColCount = 6;

        // === Row 1: merged date headers ===
        // Fixed columns span row 1-2 (merge vertically)
        var fixedHeaders = new[] { "Angajat", "Rol", "Status", "Proiecte", "Total Ore Time Manager", "Total Ore Pontaj" };
        for (int i = 0; i < fixedHeaders.Length; i++)
        {
            var cell = dataSheet.Cell(1, i + 1);
            cell.Value = fixedHeaders[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            cell.Style.Alignment.Vertical = XLAlignmentVerticalValues.Center;
            dataSheet.Range(1, i + 1, 2, i + 1).Merge();
        }

        // Date group headers (row 1) and sub-headers (row 2)
        for (int di = 0; di < dates.Count; di++)
        {
            var startCol = fixedColCount + 1 + (di * subColsPerDate);
            var dateLabel = dates[di].ToString("dd.MM.yyyy");

            // Merge sub-columns for the date header
            var dateRange = dataSheet.Range(1, startCol, 1, startCol + subColsPerDate - 1);
            dateRange.Merge();
            dateRange.Value = dateLabel;
            dateRange.Style.Font.Bold = true;
            dateRange.Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
            dateRange.Style.Font.FontColor = XLColor.White;
            dateRange.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

            // Sub-headers
            var subHeaders = new[] { "Time Manager", "Prezență", "Observații Sosire", "Observații Plecare" };
            for (int si = 0; si < subHeaders.Length; si++)
            {
                var subCell = dataSheet.Cell(2, startCol + si);
                subCell.Value = subHeaders[si];
                subCell.Style.Font.Bold = true;
                subCell.Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
                subCell.Style.Font.FontColor = XLColor.White;
                subCell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            }
        }

        var totalColCount = fixedColCount + (dates.Count * subColsPerDate);

        // Track sheet names for each employee (for hyperlinking)
        var employeeSheetNames = new List<string>();

        var row = 3; // data starts at row 3 (after 2 header rows)
        foreach (var emp in employeeGroups)
        {
            var sheetName = SanitizeSheetName(emp.UserName, usedSheetNames);
            employeeSheetNames.Add(sheetName);

            dataSheet.Cell(row, 1).Value = emp.UserName;
            dataSheet.Cell(row, 2).Value = emp.UserRole;
            dataSheet.Cell(row, 3).Value = emp.IsActive ? "Activ" : "Inactiv";
            dataSheet.Cell(row, 4).Value = emp.ProjectCount;

            // Col 5: Total Hours from Time Manager
            dataSheet.Cell(row, 5).Value = (double)emp.TotalHours / 24.0;
            dataSheet.Cell(row, 5).Style.NumberFormat.Format = "[h]:mm";

            // Col 6: Total tablet attendance (sum of per-day Prezență)
            decimal totalAttHours = 0;
            if (attendanceHours != null && attendanceHours.TryGetValue(emp.UserId, out var empAttTotals))
            {
                totalAttHours = empAttTotals.Values.Sum();
            }
            if (totalAttHours > 0)
            {
                dataSheet.Cell(row, 6).Value = (double)totalAttHours / 24.0;
            }
            dataSheet.Cell(row, 6).Style.NumberFormat.Format = "[h]:mm";

            // Per-date columns
            dailyLookup.TryGetValue(emp.UserId, out var empDaily);
            Dictionary<DateTime, DailyAttendanceObservations>? empObsMap = null;
            attendanceObservations?.TryGetValue(emp.UserId, out empObsMap);
            for (int di = 0; di < dates.Count; di++)
            {
                var startCol = fixedColCount + 1 + (di * subColsPerDate);
                var tmCol = startCol;       // Time Manager
                var attCol = startCol + 1;  // Attendance
                var inObsCol = startCol + 2;  // Clock-in Obs
                var outObsCol = startCol + 3; // Clock-out Obs

                // Time Manager: translated hours
                decimal dayHours = 0;
                if (empDaily != null && empDaily.TryGetValue(dates[di].Date, out var h))
                    dayHours = h;

                if (dayHours > 0)
                {
                    dataSheet.Cell(row, tmCol).Value = (double)dayHours / 24.0;
                }
                dataSheet.Cell(row, tmCol).Style.NumberFormat.Format = "[h]:mm";

                // Attendance: fill from tablet attendance data if available
                if (attendanceHours != null
                    && attendanceHours.TryGetValue(emp.UserId, out var empAttendance)
                    && empAttendance.TryGetValue(dates[di].Date, out var attHours)
                    && attHours > 0)
                {
                    dataSheet.Cell(row, attCol).Value = (double)attHours / 24.0;
                }
                dataSheet.Cell(row, attCol).Style.NumberFormat.Format = "[h]:mm";

                // Clock-in / Clock-out observations
                if (empObsMap != null && empObsMap.TryGetValue(dates[di].Date, out var dayObs))
                {
                    if (!string.IsNullOrWhiteSpace(dayObs.SignInObservations))
                    {
                        dataSheet.Cell(row, inObsCol).Value = dayObs.SignInObservations;
                    }
                    if (!string.IsNullOrWhiteSpace(dayObs.SignOutObservations))
                    {
                        dataSheet.Cell(row, outObsCol).Value = dayObs.SignOutObservations;
                    }
                }
                dataSheet.Cell(row, inObsCol).Style.Alignment.WrapText = true;
                dataSheet.Cell(row, outObsCol).Style.Alignment.WrapText = true;
            }

            if (!emp.IsActive)
            {
                dataSheet.Row(row).Style.Font.FontColor = XLColor.Gray;
            }

            row++;
        }

        // Table borders
        if (row > 3)
        {
            var tableRange = dataSheet.Range(1, 1, row - 1, totalColCount);
            tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            tableRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }
        dataSheet.Columns().AdjustToContents();

        // AdjustToContents ignores vertically-merged headers (rows 1-2 for the
        // first 6 columns), so it shrinks them to the short data values and
        // truncates the header text. Pin minimum widths that fit the headers.
        var fixedColMinWidths = new double[] { 20, 8, 10, 10, 25, 20 };
        for (int i = 0; i < fixedColMinWidths.Length; i++)
        {
            var col = dataSheet.Column(i + 1);
            if (col.Width < fixedColMinWidths[i]) col.Width = fixedColMinWidths[i];
        }

        // Create individual employee sheets
        for (int i = 0; i < employeeGroups.Count; i++)
        {
            var emp = employeeGroups[i];
            var sheetName = employeeSheetNames[i];
            var empSheet = workbook.Worksheets.Add(sheetName);
            List<TabletAttendanceDto>? empAttendance = null;
            attendanceRecordsByUser?.TryGetValue(emp.UserId, out empAttendance);
            BuildEmployeeDetailSheet(empSheet, emp.UserName, emp.UserRole, emp.IsActive, emp.Entries, empAttendance);
        }

        // Add hyperlinks from main sheet to employee sheets
        for (int i = 0; i < employeeSheetNames.Count; i++)
        {
            var cell = dataSheet.Cell(i + 3, 1); // data starts at row 3
            cell.SetHyperlink(new XLHyperlink($"'{employeeSheetNames[i]}'!A1"));
            cell.Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);
            cell.Style.Font.Underline = XLFontUnderlineValues.Single;
        }

        // By Role sheet
        var roleSheet = workbook.Worksheets.Add("După Rol");
        BuildRoleSheet(roleSheet, report.ChartData.HoursByRole);

        // Top Employees sheet
        var employeesSheet = workbook.Worksheets.Add("Top Angajați");
        BuildTopEmployeesSheet(employeesSheet, report.ChartData.TopEmployees);

        // Top Projects sheet
        var projectsSheet = workbook.Worksheets.Add("Top Proiecte");
        BuildTopProjectsSheet(projectsSheet, report.ChartData.TopProjects);

        // Pre-compute and cache formula results so Excel's Protected View (which
        // shows cached values only, no formula execution) displays the correct
        // values on "download + open" without requiring "Enable Editing" first.
        workbook.RecalculateAllFormulas();

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        stream.Position = 0;
        return Task.FromResult(stream.ToArray());
    }

    private static void BuildSummarySheet(IXLWorksheet sheet, HoursWorkedReportResponseDto report)
    {
        // Title
        sheet.Cell("A1").Value = "Raport Ore Lucrate";
        sheet.Cell("A1").Style.Font.Bold = true;
        sheet.Cell("A1").Style.Font.FontSize = 16;

        // Report info
        sheet.Cell("A3").Value = "Perioadă:";
        sheet.Cell("B3").Value = report.Period;
        sheet.Cell("A4").Value = "Dată Început:";
        sheet.Cell("B4").Value = report.StartDate.ToString("yyyy-MM-dd");
        sheet.Cell("A5").Value = "Dată Sfârșit:";
        sheet.Cell("B5").Value = report.EndDate.ToString("yyyy-MM-dd");
        sheet.Cell("A6").Value = "Generat La:";
        sheet.Cell("B6").Value = report.GeneratedAt.ToString("yyyy-MM-dd HH:mm:ss");

        // Summary stats
        sheet.Cell("A8").Value = "Sumar";
        sheet.Cell("A8").Style.Font.Bold = true;

        sheet.Cell("A9").Value = "Total Ore:";
        sheet.Cell("B9").Value = report.Summary.TotalHours;
        sheet.Cell("B9").Style.NumberFormat.Format = "#,##0.00";

        sheet.Cell("A10").Value = "Total Angajați:";
        sheet.Cell("B10").Value = report.Summary.TotalEmployees;

        sheet.Cell("A11").Value = "Total Proiecte:";
        sheet.Cell("B11").Value = report.Summary.TotalProjects;

        sheet.Cell("A12").Value = "Medie Ore/Angajat:";
        sheet.Cell("B12").Value = report.Summary.AverageHoursPerEmployee;
        sheet.Cell("B12").Style.NumberFormat.Format = "#,##0.00";

        sheet.Columns().AdjustToContents();
    }

    private void BuildEmployeeDetailSheet(
        IXLWorksheet sheet,
        string userName, string userRole, bool isActive,
        List<HoursWorkedEntryDto> entries,
        List<TabletAttendanceDto>? attendanceRecords = null)
    {
        // Employee header info
        sheet.Cell("A1").Value = userName;
        sheet.Cell("A1").Style.Font.Bold = true;
        sheet.Cell("A1").Style.Font.FontSize = 14;
        sheet.Cell("A1").Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);

        sheet.Cell("A2").Value = "Rol:";
        sheet.Cell("A2").Style.Font.Bold = true;
        sheet.Cell("B2").Value = userRole;
        sheet.Cell("A3").Value = "Status:";
        sheet.Cell("A3").Style.Font.Bold = true;
        sheet.Cell("B3").Value = isActive ? "Activ" : "Inactiv";
        sheet.Cell("A4").Value = "Total Ore:";
        sheet.Cell("A4").Style.Font.Bold = true;
        sheet.Cell("B4").Value = entries.Sum(e => e.TotalHours);
        sheet.Cell("B4").Style.NumberFormat.Format = "#,##0.00";
        sheet.Cell("A5").Value = "Proiecte:";
        sheet.Cell("A5").Style.Font.Bold = true;
        sheet.Cell("B5").Value = entries.Select(e => e.ProjectId).Distinct().Count();

        // Back link to main sheet
        sheet.Cell("D1").Value = "\u2190 Înapoi la Sumar";
        sheet.Cell("D1").SetHyperlink(new XLHyperlink("'Ore Lucrate'!A1"));
        sheet.Cell("D1").Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);
        sheet.Cell("D1").Style.Font.Underline = XLFontUnderlineValues.Single;

        // Detail table
        var headers = new[] { "Proiect", "Perioadă", "Ore" };
        var startRow = 7;
        for (int i = 0; i < headers.Length; i++)
        {
            sheet.Cell(startRow, i + 1).Value = headers[i];
            sheet.Cell(startRow, i + 1).Style.Font.Bold = true;
            sheet.Cell(startRow, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
            sheet.Cell(startRow, i + 1).Style.Font.FontColor = XLColor.White;
        }

        var row = startRow + 1;
        foreach (var entry in entries.OrderBy(e => e.ProjectName).ThenBy(e => e.PeriodStart))
        {
            sheet.Cell(row, 1).Value = entry.ProjectName ?? "N/A";
            sheet.Cell(row, 2).Value = entry.PeriodLabel;
            sheet.Cell(row, 3).Value = entry.TotalHours;
            sheet.Cell(row, 3).Style.NumberFormat.Format = "#,##0.00";
            row++;
        }

        // Table borders on detail data
        var dataEndRow = startRow + entries.Count;
        if (dataEndRow > startRow)
        {
            var tableRange = sheet.Range(startRow, 1, dataEndRow, headers.Length);
            tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            tableRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }

        // Per-project subtotals (only if more than one project)
        var projectGroups = entries
            .GroupBy(e => new { e.ProjectId, e.ProjectName })
            .OrderBy(g => g.Key.ProjectName)
            .ToList();

        if (projectGroups.Count > 1)
        {
            row++; // blank row
            sheet.Cell(row, 1).Value = "Totaluri per Proiect";
            sheet.Cell(row, 1).Style.Font.Bold = true;
            sheet.Cell(row, 1).Style.Font.FontSize = 11;
            row++;

            var subtotalHeaders = new[] { "Proiect", "Total Ore" };
            for (int i = 0; i < subtotalHeaders.Length; i++)
            {
                sheet.Cell(row, i + 1).Value = subtotalHeaders[i];
                sheet.Cell(row, i + 1).Style.Font.Bold = true;
                sheet.Cell(row, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
                sheet.Cell(row, i + 1).Style.Font.FontColor = XLColor.White;
            }
            var subtotalStartRow = row;
            row++;

            foreach (var pg in projectGroups)
            {
                sheet.Cell(row, 1).Value = pg.Key.ProjectName ?? "N/A";
                sheet.Cell(row, 2).Value = pg.Sum(e => e.TotalHours);
                sheet.Cell(row, 2).Style.NumberFormat.Format = "#,##0.00";
                row++;
            }

            // Borders on subtotal table
            var subtotalRange = sheet.Range(subtotalStartRow, 1, row - 1, subtotalHeaders.Length);
            subtotalRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            subtotalRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }

        // Clock-in / Clock-out table ("Pontaje"). Stored timestamps are UTC; we display them
        // in Romania local time so users see the wall-clock times they actually clocked in/out at.
        if (attendanceRecords != null && attendanceRecords.Count > 0)
        {
            row++; // blank row before the section
            row++;
            sheet.Cell(row, 1).Value = "Pontaj conform tableta (pontaj fizic)";
            sheet.Cell(row, 1).Style.Font.Bold = true;
            sheet.Cell(row, 1).Style.Font.FontSize = 11;
            row++;

            var pontajeHeaders = new[] { "Data", "Ora Sosire", "Ora Plecare", "Total Ore Lucrate" };
            for (int i = 0; i < pontajeHeaders.Length; i++)
            {
                sheet.Cell(row, i + 1).Value = pontajeHeaders[i];
                sheet.Cell(row, i + 1).Style.Font.Bold = true;
                sheet.Cell(row, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
                sheet.Cell(row, i + 1).Style.Font.FontColor = XLColor.White;
                sheet.Cell(row, i + 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            }
            var pontajeStartRow = row;
            row++;

            var roTz = GetRomaniaTimeZone();
            foreach (var rec in attendanceRecords.OrderBy(r => r.StartTime))
            {
                var startLocal = ConvertFromUtc(rec.StartTime, roTz);
                sheet.Cell(row, 1).Value = startLocal.ToString("dd.MM.yyyy");
                sheet.Cell(row, 2).Value = startLocal.ToString("HH:mm");

                if (rec.EndTime.HasValue)
                {
                    var endLocal = ConvertFromUtc(rec.EndTime.Value, roTz);
                    sheet.Cell(row, 3).Value = endLocal.ToString("HH:mm");

                    var worked = rec.EndTime.Value - rec.StartTime;
                    sheet.Cell(row, 4).Value = worked.TotalDays;
                    sheet.Cell(row, 4).Style.NumberFormat.Format = "[h]:mm";
                }
                else
                {
                    sheet.Cell(row, 3).Value = "Încă lucrează";
                    sheet.Cell(row, 3).Style.Font.Italic = true;
                    sheet.Cell(row, 3).Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);
                    // Total left blank — duration is undefined while still on shift.
                }

                sheet.Cell(row, 2).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
                sheet.Cell(row, 3).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
                sheet.Cell(row, 4).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
                row++;
            }

            var pontajeRange = sheet.Range(pontajeStartRow, 1, row - 1, pontajeHeaders.Length);
            pontajeRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            pontajeRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }

        sheet.Columns().AdjustToContents();
    }

    private TimeZoneInfo GetRomaniaTimeZone()
    {
        // Try IANA (Linux/macOS) first, then Windows ID, then fall back to UTC.
        foreach (var id in new[] { "Europe/Bucharest", "GTB Standard Time" })
        {
            try { return TimeZoneInfo.FindSystemTimeZoneById(id); }
            catch (TimeZoneNotFoundException) { }
            catch (InvalidTimeZoneException) { }
        }
        _logger.LogWarning(
            "Romania time zone not available on this host (tried 'Europe/Bucharest' and 'GTB Standard Time'); " +
            "Pontaje table will display UTC times instead of local Bucharest times.");
        return TimeZoneInfo.Utc;
    }

    private static DateTime ConvertFromUtc(DateTime value, TimeZoneInfo tz)
    {
        var utc = value.Kind == DateTimeKind.Utc
            ? value
            : DateTime.SpecifyKind(value, DateTimeKind.Utc);
        return TimeZoneInfo.ConvertTimeFromUtc(utc, tz);
    }

    /// <summary>
    /// Sanitize a name for use as an Excel sheet name (max 31 chars, no invalid chars).
    /// Handles duplicate names by appending a numeric suffix.
    /// </summary>
    private static string SanitizeSheetName(string name, HashSet<string> usedNames)
    {
        // Remove invalid characters for sheet names
        var sanitized = name;
        foreach (var c in new[] { '\\', '/', '?', '*', '[', ']', ':' })
        {
            sanitized = sanitized.Replace(c.ToString(), "");
        }

        if (string.IsNullOrWhiteSpace(sanitized))
            sanitized = "Angajat";

        // Truncate to 31 characters (Excel limit)
        if (sanitized.Length > 31)
            sanitized = sanitized[..31];

        // Handle duplicates
        var finalName = sanitized;
        var counter = 2;
        while (!usedNames.Add(finalName))
        {
            var suffix = $" ({counter})";
            finalName = sanitized.Length + suffix.Length > 31
                ? sanitized[..(31 - suffix.Length)] + suffix
                : sanitized + suffix;
            counter++;
        }

        return finalName;
    }

    private static void BuildRoleSheet(IXLWorksheet sheet, List<RoleHoursDto> hoursByRole)
    {
        sheet.Cell("A1").Value = "Rol";
        sheet.Cell("B1").Value = "Total Ore";
        sheet.Cell("C1").Value = "Număr Angajați";

        sheet.Range("A1:C1").Style.Font.Bold = true;
        sheet.Range("A1:C1").Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
        sheet.Range("A1:C1").Style.Font.FontColor = XLColor.White;

        var row = 2;
        foreach (var item in hoursByRole)
        {
            sheet.Cell(row, 1).Value = item.Role;
            sheet.Cell(row, 2).Value = item.TotalHours;
            sheet.Cell(row, 2).Style.NumberFormat.Format = "#,##0.00";
            sheet.Cell(row, 3).Value = item.EmployeeCount;
            row++;
        }

        sheet.Columns().AdjustToContents();
    }

    private static void BuildTopEmployeesSheet(IXLWorksheet sheet, List<EmployeeHoursDto> employees)
    {
        sheet.Cell("A1").Value = "Angajat";
        sheet.Cell("B1").Value = "Rol";
        sheet.Cell("C1").Value = "Total Ore";

        sheet.Range("A1:C1").Style.Font.Bold = true;
        sheet.Range("A1:C1").Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
        sheet.Range("A1:C1").Style.Font.FontColor = XLColor.White;

        var row = 2;
        foreach (var emp in employees)
        {
            sheet.Cell(row, 1).Value = emp.UserName;
            sheet.Cell(row, 2).Value = emp.Role;
            sheet.Cell(row, 3).Value = emp.TotalHours;
            sheet.Cell(row, 3).Style.NumberFormat.Format = "#,##0.00";
            row++;
        }

        sheet.Columns().AdjustToContents();
    }

    private static void BuildTopProjectsSheet(IXLWorksheet sheet, List<ProjectHoursDto> projects)
    {
        sheet.Cell("A1").Value = "Proiect";
        sheet.Cell("B1").Value = "Total Ore";
        sheet.Cell("C1").Value = "Număr Angajați";

        sheet.Range("A1:C1").Style.Font.Bold = true;
        sheet.Range("A1:C1").Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
        sheet.Range("A1:C1").Style.Font.FontColor = XLColor.White;

        var row = 2;
        foreach (var proj in projects)
        {
            sheet.Cell(row, 1).Value = proj.ProjectName;
            sheet.Cell(row, 2).Value = proj.TotalHours;
            sheet.Cell(row, 2).Style.NumberFormat.Format = "#,##0.00";
            sheet.Cell(row, 3).Value = proj.EmployeeCount;
            row++;
        }

        sheet.Columns().AdjustToContents();
    }

    // ==================== Overtime Report Export ====================

    public Task<byte[]> ExportOvertimeReportAsync(
        OvertimeReportResponseDto report,
        CancellationToken cancellationToken = default)
    {
        using var workbook = new XLWorkbook();
        var usedSheetNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Group entries by employee
        var employeeGroups = report.Entries
            .GroupBy(e => e.RequesterId)
            .Select(g =>
            {
                var first = g.First();
                var entries = g.ToList();
                return new
                {
                    RequesterId = g.Key,
                    first.RequesterName,
                    Entries = entries,
                    PendingCount = entries.Count(e => e.Status == "PendingPM" || e.Status == "PendingGM" || e.Status == "ApprovedPM"),
                    ApprovedCount = entries.Count(e => e.Status == "ApprovedGM"),
                    DeniedCount = entries.Count(e => e.Status == "DeniedPM" || e.Status == "DeniedGM"),
                    TotalEstimated = entries.Sum(e => e.EstimatedHours),
                    TotalApproved = entries.Where(e => e.Status == "ApprovedGM").Sum(e => e.ActualHours ?? e.EstimatedHours)
                };
            })
            .OrderBy(e => e.RequesterName)
            .ToList();

        // Sheet 1: Employee Statistics (one row per employee)
        var statsSheet = workbook.Worksheets.Add("Statistici Angajați");
        usedSheetNames.Add("Statistici Angajați");

        var statsHeaders = new[] { "Nume Angajat", "În Așteptare", "Aprobate", "Refuzate", "Total Ore Estimate", "Total Ore Aprobate" };
        for (int i = 0; i < statsHeaders.Length; i++)
        {
            statsSheet.Cell(1, i + 1).Value = statsHeaders[i];
            statsSheet.Cell(1, i + 1).Style.Font.Bold = true;
            statsSheet.Cell(1, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
            statsSheet.Cell(1, i + 1).Style.Font.FontColor = XLColor.White;
        }

        var employeeSheetNames = new List<string>();
        var sRow = 2;
        foreach (var emp in employeeGroups)
        {
            var sheetName = SanitizeSheetName(emp.RequesterName, usedSheetNames);
            employeeSheetNames.Add(sheetName);

            statsSheet.Cell(sRow, 1).Value = emp.RequesterName;
            statsSheet.Cell(sRow, 2).Value = emp.PendingCount;
            statsSheet.Cell(sRow, 3).Value = emp.ApprovedCount;
            statsSheet.Cell(sRow, 4).Value = emp.DeniedCount;
            statsSheet.Cell(sRow, 5).Value = emp.TotalEstimated;
            statsSheet.Cell(sRow, 5).Style.NumberFormat.Format = "#,##0.00";
            statsSheet.Cell(sRow, 6).Value = emp.TotalApproved;
            statsSheet.Cell(sRow, 6).Style.NumberFormat.Format = "#,##0.00";
            sRow++;
        }

        if (sRow > 2)
        {
            var tableRange = statsSheet.Range(1, 1, sRow - 1, statsHeaders.Length);
            tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            tableRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }
        statsSheet.Columns().AdjustToContents();

        // Create individual employee sheets for overtime
        for (int i = 0; i < employeeGroups.Count; i++)
        {
            var emp = employeeGroups[i];
            var empSheet = workbook.Worksheets.Add(employeeSheetNames[i]);
            BuildOvertimeEmployeeDetailSheet(empSheet, emp.RequesterName, emp.Entries);
        }

        // Hyperlink employee names to their sheets
        for (int i = 0; i < employeeSheetNames.Count; i++)
        {
            var cell = statsSheet.Cell(i + 2, 1);
            cell.SetHyperlink(new XLHyperlink($"'{employeeSheetNames[i]}'!A1"));
            cell.Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);
            cell.Style.Font.Underline = XLFontUnderlineValues.Single;
        }

        // Sheet: Approved Requests (flat list)
        var approvedEntries = report.Entries.Where(e => e.Status == "ApprovedGM").ToList();
        var approvedSheet = workbook.Worksheets.Add("Cereri Aprobate");
        BuildOvertimeDetailSheet(approvedSheet, approvedEntries, includesDeniedBy: false);

        // Sheet: Denied Requests (flat list)
        var deniedEntries = report.Entries.Where(e => e.Status == "DeniedPM" || e.Status == "DeniedGM").ToList();
        var deniedSheet = workbook.Worksheets.Add("Cereri Refuzate");
        BuildOvertimeDetailSheet(deniedSheet, deniedEntries, includesDeniedBy: true);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        stream.Position = 0;
        return Task.FromResult(stream.ToArray());
    }

    private static void BuildOvertimeEmployeeDetailSheet(
        IXLWorksheet sheet, string employeeName, List<OvertimeReportEntryDto> entries)
    {
        // Header
        sheet.Cell("A1").Value = employeeName;
        sheet.Cell("A1").Style.Font.Bold = true;
        sheet.Cell("A1").Style.Font.FontSize = 14;
        sheet.Cell("A1").Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);

        sheet.Cell("A2").Value = "Total Cereri:";
        sheet.Cell("A2").Style.Font.Bold = true;
        sheet.Cell("B2").Value = entries.Count;
        sheet.Cell("A3").Value = "Total Ore Estimate:";
        sheet.Cell("A3").Style.Font.Bold = true;
        sheet.Cell("B3").Value = entries.Sum(e => e.EstimatedHours);
        sheet.Cell("B3").Style.NumberFormat.Format = "#,##0.00";

        // Back link
        sheet.Cell("D1").Value = "\u2190 Înapoi la Sumar";
        sheet.Cell("D1").SetHyperlink(new XLHyperlink("'Statistici Angajați'!A1"));
        sheet.Cell("D1").Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);
        sheet.Cell("D1").Style.Font.Underline = XLFontUnderlineValues.Single;

        // Detail table
        var headers = new[] { "Proiect", "Status", "Ore Estimate", "Ore Actuale", "Motiv", "Dată Cerere" };
        var startRow = 5;
        for (int i = 0; i < headers.Length; i++)
        {
            sheet.Cell(startRow, i + 1).Value = headers[i];
            sheet.Cell(startRow, i + 1).Style.Font.Bold = true;
            sheet.Cell(startRow, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
            sheet.Cell(startRow, i + 1).Style.Font.FontColor = XLColor.White;
        }

        var row = startRow + 1;
        foreach (var entry in entries.OrderByDescending(e => e.RequestedAt))
        {
            sheet.Cell(row, 1).Value = entry.ProjectName;
            sheet.Cell(row, 2).Value = FormatOvertimeStatus(entry.Status);
            sheet.Cell(row, 3).Value = entry.EstimatedHours;
            sheet.Cell(row, 3).Style.NumberFormat.Format = "#,##0.00";
            sheet.Cell(row, 4).Value = entry.ActualHours ?? 0;
            sheet.Cell(row, 4).Style.NumberFormat.Format = "#,##0.00";
            sheet.Cell(row, 5).Value = entry.UserReason;
            sheet.Cell(row, 6).Value = entry.RequestedAt.ToString("yyyy-MM-dd HH:mm");
            row++;
        }

        if (row > startRow + 1)
        {
            var tableRange = sheet.Range(startRow, 1, row - 1, headers.Length);
            tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            tableRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }
        sheet.Columns().AdjustToContents();
    }

    private static string FormatOvertimeStatus(string status) => status switch
    {
        "ApprovedGM" => "Aprobată",
        "DeniedPM" => "Refuzată (PM)",
        "DeniedGM" => "Refuzată (GM)",
        "PendingPM" => "În Așteptare PM",
        "PendingGM" => "În Așteptare GM",
        "ApprovedPM" => "Aprobată PM",
        _ => status
    };

    // ==================== Projects Report Export ====================

    public Task<byte[]> ExportProjectsReportAsync(
        ProjectsReportResponseDto report,
        CancellationToken cancellationToken = default)
    {
        using var workbook = new XLWorkbook();
        var usedSheetNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Summary sheet
        var summarySheet = workbook.Worksheets.Add("Sumar");
        usedSheetNames.Add("Sumar");
        BuildProjectsSummarySheet(summarySheet, report);

        // Projects Overview sheet — one row per project with clickable names
        var dataSheet = workbook.Worksheets.Add("Proiecte");
        usedSheetNames.Add("Proiecte");

        var headers = new[] { "Cod Proiect", "Nume Proiect", "PM", "Status", "Ore Lucrate", "Membri Echipă", "Cereri OT", "Ore OT", "Rată Aprobare %" };
        for (int i = 0; i < headers.Length; i++)
        {
            dataSheet.Cell(1, i + 1).Value = headers[i];
            dataSheet.Cell(1, i + 1).Style.Font.Bold = true;
            dataSheet.Cell(1, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
            dataSheet.Cell(1, i + 1).Style.Font.FontColor = XLColor.White;
        }

        var projectSheetNames = new List<string>();
        var row = 2;
        foreach (var entry in report.Entries)
        {
            var sheetName = SanitizeSheetName(entry.ProjectName, usedSheetNames);
            projectSheetNames.Add(sheetName);

            dataSheet.Cell(row, 1).Value = entry.ProjectId;
            dataSheet.Cell(row, 2).Value = entry.ProjectName;
            dataSheet.Cell(row, 3).Value = entry.PMName ?? "-";
            dataSheet.Cell(row, 4).Value = entry.IsActive ? "Activ" : "Arhivat";
            dataSheet.Cell(row, 5).Value = entry.TotalHoursWorked;
            dataSheet.Cell(row, 5).Style.NumberFormat.Format = "#,##0.00";
            dataSheet.Cell(row, 6).Value = entry.TeamMemberCount;
            dataSheet.Cell(row, 7).Value = entry.OvertimeRequestCount;
            dataSheet.Cell(row, 8).Value = entry.TotalOvertimeHours;
            dataSheet.Cell(row, 8).Style.NumberFormat.Format = "#,##0.00";
            dataSheet.Cell(row, 9).Value = entry.ApprovalRate;
            dataSheet.Cell(row, 9).Style.NumberFormat.Format = "#,##0.0";

            if (!entry.IsActive)
            {
                dataSheet.Row(row).Style.Font.FontColor = XLColor.Gray;
            }

            row++;
        }

        if (row > 2)
        {
            var tableRange = dataSheet.Range(1, 1, row - 1, headers.Length);
            tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            tableRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }
        dataSheet.Columns().AdjustToContents();

        // Create individual project detail sheets
        for (int i = 0; i < report.Entries.Count; i++)
        {
            var projSheet = workbook.Worksheets.Add(projectSheetNames[i]);
            BuildProjectDetailSheet(projSheet, report.Entries[i]);
        }

        // Add hyperlinks from project names to their sheets
        for (int i = 0; i < projectSheetNames.Count; i++)
        {
            var cell = dataSheet.Cell(i + 2, 2); // Column 2 = Project Name
            cell.SetHyperlink(new XLHyperlink($"'{projectSheetNames[i]}'!A1"));
            cell.Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);
            cell.Style.Font.Underline = XLFontUnderlineValues.Single;
        }

        // Top Projects by Hours sheet
        var topSheet = workbook.Worksheets.Add("Top Proiecte după Ore");
        BuildProjectsTopHoursSheet(topSheet, report.ChartData.HoursDistribution);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        stream.Position = 0;
        return Task.FromResult(stream.ToArray());
    }

    private static void BuildProjectsSummarySheet(IXLWorksheet sheet, ProjectsReportResponseDto report)
    {
        sheet.Cell("A1").Value = "Raport Proiecte";
        sheet.Cell("A1").Style.Font.Bold = true;
        sheet.Cell("A1").Style.Font.FontSize = 16;

        sheet.Cell("A3").Value = "Perioadă:";
        sheet.Cell("B3").Value = report.Period;
        sheet.Cell("A4").Value = "Dată Început:";
        sheet.Cell("B4").Value = report.StartDate.ToString("yyyy-MM-dd");
        sheet.Cell("A5").Value = "Dată Sfârșit:";
        sheet.Cell("B5").Value = report.EndDate.ToString("yyyy-MM-dd");
        sheet.Cell("A6").Value = "Generat La:";
        sheet.Cell("B6").Value = report.GeneratedAt.ToString("yyyy-MM-dd HH:mm:ss");

        sheet.Cell("A8").Value = "Sumar";
        sheet.Cell("A8").Style.Font.Bold = true;

        sheet.Cell("A9").Value = "Total Proiecte:";
        sheet.Cell("B9").Value = report.Summary.TotalProjects;

        sheet.Cell("A10").Value = "Proiecte Active:";
        sheet.Cell("B10").Value = report.Summary.ActiveProjects;

        sheet.Cell("A11").Value = "Total Membri Echipă:";
        sheet.Cell("B11").Value = report.Summary.TotalTeamMembers;

        sheet.Cell("A12").Value = "Total Ore Lucrate:";
        sheet.Cell("B12").Value = report.Summary.TotalHoursWorked;
        sheet.Cell("B12").Style.NumberFormat.Format = "#,##0.00";

        sheet.Cell("A13").Value = "Total Ore OT:";
        sheet.Cell("B13").Value = report.Summary.TotalOvertimeHours;
        sheet.Cell("B13").Style.NumberFormat.Format = "#,##0.00";

        sheet.Cell("A14").Value = "Medie Ore/Proiect:";
        sheet.Cell("B14").Value = report.Summary.AverageHoursPerProject;
        sheet.Cell("B14").Style.NumberFormat.Format = "#,##0.00";

        sheet.Columns().AdjustToContents();
    }

    private static void BuildProjectDetailSheet(IXLWorksheet sheet, ProjectsReportEntryDto project)
    {
        // Project header
        sheet.Cell("A1").Value = $"{project.ProjectId} — {project.ProjectName}";
        sheet.Cell("A1").Style.Font.Bold = true;
        sheet.Cell("A1").Style.Font.FontSize = 14;
        sheet.Cell("A1").Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);

        sheet.Cell("A2").Value = "PM:";
        sheet.Cell("A2").Style.Font.Bold = true;
        sheet.Cell("B2").Value = project.PMName ?? "N/A";
        sheet.Cell("A3").Value = "Status:";
        sheet.Cell("A3").Style.Font.Bold = true;
        sheet.Cell("B3").Value = project.IsActive ? "Activ" : "Arhivat";
        sheet.Cell("A4").Value = "Total Ore:";
        sheet.Cell("A4").Style.Font.Bold = true;
        sheet.Cell("B4").Value = project.TotalHoursWorked;
        sheet.Cell("B4").Style.NumberFormat.Format = "#,##0.00";
        sheet.Cell("A5").Value = "Membri Echipă:";
        sheet.Cell("A5").Style.Font.Bold = true;
        sheet.Cell("B5").Value = project.TeamMemberCount;
        sheet.Cell("A6").Value = "Cereri OT:";
        sheet.Cell("A6").Style.Font.Bold = true;
        sheet.Cell("B6").Value = project.OvertimeRequestCount;
        sheet.Cell("A7").Value = "Ore OT:";
        sheet.Cell("A7").Style.Font.Bold = true;
        sheet.Cell("B7").Value = project.TotalOvertimeHours;
        sheet.Cell("B7").Style.NumberFormat.Format = "#,##0.00";
        sheet.Cell("A8").Value = "Rată Aprobare:";
        sheet.Cell("A8").Style.Font.Bold = true;
        sheet.Cell("B8").Value = project.ApprovalRate;
        sheet.Cell("B8").Style.NumberFormat.Format = "#,##0.0\"%\"";

        // Back link
        sheet.Cell("D1").Value = "\u2190 Înapoi la Proiecte";
        sheet.Cell("D1").SetHyperlink(new XLHyperlink("'Proiecte'!A1"));
        sheet.Cell("D1").Style.Font.FontColor = XLColor.FromHtml(PrimaryColor);
        sheet.Cell("D1").Style.Font.Underline = XLFontUnderlineValues.Single;

        // Top Contributors table
        if (project.TopContributors.Count > 0)
        {
            var startRow = 10;
            sheet.Cell(startRow, 1).Value = "Top Contribuitori";
            sheet.Cell(startRow, 1).Style.Font.Bold = true;
            sheet.Cell(startRow, 1).Style.Font.FontSize = 11;
            startRow++;

            var contribHeaders = new[] { "Membru Echipă", "Ore" };
            for (int i = 0; i < contribHeaders.Length; i++)
            {
                sheet.Cell(startRow, i + 1).Value = contribHeaders[i];
                sheet.Cell(startRow, i + 1).Style.Font.Bold = true;
                sheet.Cell(startRow, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
                sheet.Cell(startRow, i + 1).Style.Font.FontColor = XLColor.White;
            }

            var cRow = startRow + 1;
            foreach (var contributor in project.TopContributors.OrderByDescending(c => c.Hours))
            {
                sheet.Cell(cRow, 1).Value = contributor.UserName;
                sheet.Cell(cRow, 2).Value = contributor.Hours;
                sheet.Cell(cRow, 2).Style.NumberFormat.Format = "#,##0.00";
                cRow++;
            }

            if (cRow > startRow + 1)
            {
                var tableRange = sheet.Range(startRow, 1, cRow - 1, contribHeaders.Length);
                tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
                tableRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
            }
        }

        sheet.Columns().AdjustToContents();
    }

    private static void BuildProjectsTopHoursSheet(IXLWorksheet sheet, List<ProjectHoursDistributionDto> distribution)
    {
        sheet.Cell("A1").Value = "Proiect";
        sheet.Cell("B1").Value = "Total Ore";
        sheet.Cell("C1").Value = "Membri Echipă";

        sheet.Range("A1:C1").Style.Font.Bold = true;
        sheet.Range("A1:C1").Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
        sheet.Range("A1:C1").Style.Font.FontColor = XLColor.White;

        var row = 2;
        foreach (var item in distribution)
        {
            sheet.Cell(row, 1).Value = item.ProjectName;
            sheet.Cell(row, 2).Value = item.TotalHours;
            sheet.Cell(row, 2).Style.NumberFormat.Format = "#,##0.00";
            sheet.Cell(row, 3).Value = item.TeamMemberCount;
            row++;
        }

        sheet.Columns().AdjustToContents();
    }

    // ==================== Overtime Detail Sheets (flat lists) ====================

    private static void BuildOvertimeDetailSheet(IXLWorksheet sheet, List<OvertimeReportEntryDto> entries, bool includesDeniedBy)
    {
        var headersList = new List<string>
        {
            "ID Cerere", "Nume Angajat", "ID Proiect", "Nume Proiect",
            "Motiv Angajat", "Ore Estimate", "Ore Actuale", "Diferență Ore",
            "Nume PM", "Motiv PM", "Dată Decizie PM",
            "Nume GM", "Motiv GM", "Dată Decizie GM",
            "Dată Cerere", "Timp Procesare (zile)"
        };
        if (includesDeniedBy)
        {
            headersList.Add("Refuzată De");
        }

        var headers = headersList.ToArray();
        for (int i = 0; i < headers.Length; i++)
        {
            sheet.Cell(1, i + 1).Value = headers[i];
            sheet.Cell(1, i + 1).Style.Font.Bold = true;
            sheet.Cell(1, i + 1).Style.Fill.BackgroundColor = XLColor.FromHtml(PrimaryColor);
            sheet.Cell(1, i + 1).Style.Font.FontColor = XLColor.White;
        }

        var row = 2;
        foreach (var entry in entries)
        {
            sheet.Cell(row, 1).Value = entry.Id;
            sheet.Cell(row, 2).Value = entry.RequesterName;
            sheet.Cell(row, 3).Value = entry.ProjectId;
            sheet.Cell(row, 4).Value = entry.ProjectName;
            sheet.Cell(row, 5).Value = entry.UserReason;

            sheet.Cell(row, 6).Value = entry.EstimatedHours;
            sheet.Cell(row, 6).Style.NumberFormat.Format = "#,##0.00";

            sheet.Cell(row, 7).Value = entry.ActualHours ?? 0;
            sheet.Cell(row, 7).Style.NumberFormat.Format = "#,##0.00";

            sheet.Cell(row, 8).Value = entry.HoursVariance ?? 0;
            sheet.Cell(row, 8).Style.NumberFormat.Format = "#,##0.00";

            sheet.Cell(row, 9).Value = entry.PMName ?? "";
            sheet.Cell(row, 10).Value = entry.PMReason ?? "";

            if (entry.PMDecisionAt.HasValue)
            {
                sheet.Cell(row, 11).Value = entry.PMDecisionAt.Value.ToString("yyyy-MM-dd HH:mm");
            }

            sheet.Cell(row, 12).Value = entry.GMName ?? "";
            sheet.Cell(row, 13).Value = entry.GMReason ?? "";

            if (entry.GMDecisionAt.HasValue)
            {
                sheet.Cell(row, 14).Value = entry.GMDecisionAt.Value.ToString("yyyy-MM-dd HH:mm");
            }

            sheet.Cell(row, 15).Value = entry.RequestedAt.ToString("yyyy-MM-dd HH:mm");

            if (entry.TurnaroundDays.HasValue)
            {
                sheet.Cell(row, 16).Value = entry.TurnaroundDays.Value;
                sheet.Cell(row, 16).Style.NumberFormat.Format = "#,##0.0";
            }

            if (includesDeniedBy)
            {
                sheet.Cell(row, 17).Value = entry.DeniedBy ?? "";
            }

            row++;
        }

        // Borders and auto-fit
        if (row > 2)
        {
            var tableRange = sheet.Range(1, 1, row - 1, headers.Length);
            tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
            tableRange.Style.Border.InsideBorder = XLBorderStyleValues.Thin;
        }
        sheet.Columns().AdjustToContents();
    }
}
