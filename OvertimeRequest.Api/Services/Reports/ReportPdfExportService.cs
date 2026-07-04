using System.Reflection;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using OvertimeRequest.Api.DTOs.Reports;

namespace OvertimeRequest.Api.Services.Reports;

/// <summary>
/// Service for exporting reports to PDF format with company branding
/// </summary>
public class ReportPdfExportService : IReportPdfExportService
{
    // Brand colors
    private const string PrimaryColor = "#FF005E";
    private const string TextDark = "#1f2937";
    private const string TextLight = "#6b7280";
    private const string BackgroundLight = "#f9fafb";

    private readonly byte[]? _logoBytes;

    public string ContentType => "application/pdf";
    public string FileExtension => ".pdf";

    public ReportPdfExportService()
    {
        QuestPDF.Settings.License = LicenseType.Community;
        _logoBytes = LoadEmbeddedLogo();
    }

    private static byte[]? LoadEmbeddedLogo()
    {
        try
        {
            var assembly = Assembly.GetExecutingAssembly();
            var resourceName = "OvertimeRequest.Api.Assets.logo.png";

            using var stream = assembly.GetManifestResourceStream(resourceName);
            if (stream == null) return null;

            using var memoryStream = new MemoryStream();
            stream.CopyTo(memoryStream);
            return memoryStream.ToArray();
        }
        catch
        {
            return null;
        }
    }

    // ==================== Hours Worked Report ====================

    public Task<byte[]> ExportHoursWorkedReportAsync(
        HoursWorkedReportResponseDto report,
        CancellationToken cancellationToken = default)
    {
        var employeeGroups = report.Entries
            .GroupBy(e => e.UserId)
            .Select(g =>
            {
                var first = g.First();
                return new EmployeeGroup
                {
                    UserName = first.UserName,
                    UserRole = first.UserRole,
                    IsActive = first.IsActive,
                    Entries = g.ToList(),
                    TotalHours = g.Sum(e => e.TotalHours),
                    ProjectCount = g.Select(e => e.ProjectId).Distinct().Count()
                };
            })
            .OrderBy(e => e.UserName)
            .ToList();

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.DefaultTextStyle(x => x.FontSize(10));

                page.Header().Element(c => ComposeHeader(c, "Hours Worked Report", report.Period,
                    report.StartDate, report.EndDate, report.GeneratedAt));
                page.Content().Element(c => ComposeHoursWorkedContent(c, report.Summary, employeeGroups));
                page.Footer().Element(ComposeFooter);
            });
        });

        var bytes = document.GeneratePdf();
        return Task.FromResult(bytes);
    }

    private void ComposeHoursWorkedContent(IContainer container, HoursWorkedSummaryDto summary,
        List<EmployeeGroup> employeeGroups)
    {
        container.Column(column =>
        {
            column.Item().PaddingBottom(20).Element(c => ComposeSummaryCards(c, summary));

            column.Item().PaddingBottom(5).Text("Employee Overview").Bold().FontSize(12).FontColor(TextDark);
            column.Item().PaddingBottom(15).Element(c => ComposeGroupedEmployeeTable(c, employeeGroups));

            column.Item().PaddingBottom(10)
                .Text("Employee Details").Bold().FontSize(12).FontColor(TextDark);

            foreach (var emp in employeeGroups)
            {
                // EnsureSpace keeps the employee name + table header + first rows together
                column.Item().EnsureSpace(80).Element(c => ComposeEmployeeDetailSection(c, emp));
            }
        });
    }

    private void ComposeGroupedEmployeeTable(IContainer container, List<EmployeeGroup> employeeGroups)
    {
        container.Table(table =>
        {
            table.ColumnsDefinition(columns =>
            {
                columns.RelativeColumn(3);
                columns.RelativeColumn(1.2f);
                columns.RelativeColumn(1);
                columns.RelativeColumn(1);
                columns.RelativeColumn(1.2f);
            });

            table.Header(header =>
            {
                header.Cell().Background(PrimaryColor).Padding(5).Text("Employee").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).Text("Role").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).Text("Status").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Projects").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Total Hours").Bold().FontColor(Colors.White);
            });

            var isAlternate = false;
            foreach (var emp in employeeGroups)
            {
                var bgColor = isAlternate ? BackgroundLight : "#ffffff";
                var textColor = emp.IsActive ? TextDark : TextLight;

                table.Cell().Background(bgColor).Padding(5).Text(emp.UserName).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).Text(emp.UserRole).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).Text(emp.IsActive ? "Active" : "Inactive").FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(emp.ProjectCount.ToString()).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(emp.TotalHours.ToString("N2")).FontColor(textColor);

                isAlternate = !isAlternate;
            }
        });
    }

    private void ComposeEmployeeDetailSection(IContainer container, EmployeeGroup emp)
    {
        container.Column(column =>
        {
            // Employee name header with accent bar
            column.Item().PaddingBottom(4).Row(row =>
            {
                row.ConstantItem(4).Background(PrimaryColor);
                row.ConstantItem(8);
                row.RelativeItem().Column(col =>
                {
                    col.Item().Text(emp.UserName).Bold().FontSize(11).FontColor(PrimaryColor);
                    col.Item().Text($"{emp.UserRole} \u2022 {(emp.IsActive ? "Active" : "Inactive")} \u2022 {emp.TotalHours:N2} hours across {emp.ProjectCount} project(s)")
                        .FontSize(8).FontColor(TextLight);
                });
            });

            // Project detail table
            column.Item().PaddingLeft(12).PaddingBottom(8).Table(table =>
            {
                table.ColumnsDefinition(columns =>
                {
                    columns.RelativeColumn(3);
                    columns.RelativeColumn(2);
                    columns.RelativeColumn(1.2f);
                });

                table.Header(header =>
                {
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .Text("Project").Bold().FontSize(9).FontColor(TextDark);
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .Text("Period").Bold().FontSize(9).FontColor(TextDark);
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .AlignRight().Text("Hours").Bold().FontSize(9).FontColor(TextDark);
                });

                var displayEntries = emp.Entries
                    .OrderBy(e => e.ProjectName)
                    .ThenBy(e => e.PeriodStart)
                    .Take(50)
                    .ToList();

                var isAlt = false;
                foreach (var entry in displayEntries)
                {
                    var bg = isAlt ? BackgroundLight : "#ffffff";
                    table.Cell().Background(bg).Padding(3).Text(entry.ProjectName ?? "N/A").FontSize(9).FontColor(TextDark);
                    table.Cell().Background(bg).Padding(3).Text(entry.PeriodLabel).FontSize(9).FontColor(TextDark);
                    table.Cell().Background(bg).Padding(3).AlignRight().Text(entry.TotalHours.ToString("N2")).FontSize(9).FontColor(TextDark);
                    isAlt = !isAlt;
                }

                if (emp.Entries.Count > 50)
                {
                    table.Cell().ColumnSpan(3).Padding(5).AlignCenter()
                        .Text($"Showing 50 of {emp.Entries.Count} entries. Export to Excel for full data.")
                        .FontSize(8).FontColor(TextLight).Italic();
                }
            });
        });
    }

    // ==================== Overtime Report ====================

    public Task<byte[]> ExportOvertimeReportAsync(
        OvertimeReportResponseDto report,
        CancellationToken cancellationToken = default)
    {
        var employeeGroups = report.Entries
            .GroupBy(e => e.RequesterId)
            .Select(g =>
            {
                var first = g.First();
                var entries = g.ToList();
                return new OvertimeEmployeeGroup
                {
                    RequesterName = first.RequesterName,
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

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.DefaultTextStyle(x => x.FontSize(10));

                page.Header().Element(c => ComposeHeader(c, "Overtime Report", report.Period,
                    report.StartDate, report.EndDate, report.GeneratedAt));
                page.Content().Element(c => ComposeOvertimeContent(c, report.Summary, employeeGroups));
                page.Footer().Element(ComposeFooter);
            });
        });

        var bytes = document.GeneratePdf();
        return Task.FromResult(bytes);
    }

    private void ComposeOvertimeContent(IContainer container, OvertimeReportSummaryDto summary,
        List<OvertimeEmployeeGroup> employeeGroups)
    {
        container.Column(column =>
        {
            column.Item().PaddingBottom(20).Element(c => ComposeOvertimeSummaryCards(c, summary));

            column.Item().PaddingBottom(5).Text("Employee Overview").Bold().FontSize(12).FontColor(TextDark);
            column.Item().PaddingBottom(15).Element(c => ComposeOvertimeGroupedTable(c, employeeGroups));

            column.Item().PaddingBottom(10)
                .Text("Employee Details").Bold().FontSize(12).FontColor(TextDark);

            foreach (var emp in employeeGroups)
            {
                column.Item().EnsureSpace(80).Element(c => ComposeOvertimeEmployeeDetail(c, emp));
            }
        });
    }

    private void ComposeOvertimeGroupedTable(IContainer container, List<OvertimeEmployeeGroup> groups)
    {
        container.Table(table =>
        {
            table.ColumnsDefinition(columns =>
            {
                columns.RelativeColumn(3);
                columns.RelativeColumn(1);
                columns.RelativeColumn(1);
                columns.RelativeColumn(1);
                columns.RelativeColumn(1.2f);
                columns.RelativeColumn(1.2f);
            });

            table.Header(header =>
            {
                header.Cell().Background(PrimaryColor).Padding(5).Text("Employee").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Pending").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Approved").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Denied").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Est. Hours").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Appr. Hours").Bold().FontColor(Colors.White);
            });

            var isAlternate = false;
            foreach (var emp in groups)
            {
                var bgColor = isAlternate ? BackgroundLight : "#ffffff";
                table.Cell().Background(bgColor).Padding(5).Text(emp.RequesterName).FontColor(TextDark);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(emp.PendingCount.ToString()).FontColor(TextDark);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(emp.ApprovedCount.ToString()).FontColor(TextDark);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(emp.DeniedCount.ToString()).FontColor(TextDark);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(emp.TotalEstimated.ToString("N2")).FontColor(TextDark);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(emp.TotalApproved.ToString("N2")).FontColor(TextDark);
                isAlternate = !isAlternate;
            }
        });
    }

    private void ComposeOvertimeEmployeeDetail(IContainer container, OvertimeEmployeeGroup emp)
    {
        container.Column(column =>
        {
            column.Item().PaddingBottom(4).Row(row =>
            {
                row.ConstantItem(4).Background(PrimaryColor);
                row.ConstantItem(8);
                row.RelativeItem().Column(col =>
                {
                    col.Item().Text(emp.RequesterName).Bold().FontSize(11).FontColor(PrimaryColor);
                    col.Item().Text($"{emp.Entries.Count} request(s) \u2022 {emp.TotalEstimated:N2}h estimated \u2022 {emp.TotalApproved:N2}h approved")
                        .FontSize(8).FontColor(TextLight);
                });
            });

            column.Item().PaddingLeft(12).PaddingBottom(8).Table(table =>
            {
                table.ColumnsDefinition(columns =>
                {
                    columns.RelativeColumn(2.5f);
                    columns.RelativeColumn(1.2f);
                    columns.RelativeColumn(1);
                    columns.RelativeColumn(1);
                    columns.RelativeColumn(1.5f);
                });

                table.Header(header =>
                {
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .Text("Project").Bold().FontSize(9).FontColor(TextDark);
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .Text("Status").Bold().FontSize(9).FontColor(TextDark);
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .AlignRight().Text("Est. Hours").Bold().FontSize(9).FontColor(TextDark);
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .AlignRight().Text("Act. Hours").Bold().FontSize(9).FontColor(TextDark);
                    header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                        .Text("Requested At").Bold().FontSize(9).FontColor(TextDark);
                });

                var displayEntries = emp.Entries
                    .OrderByDescending(e => e.RequestedAt)
                    .Take(50)
                    .ToList();

                var isAlt = false;
                foreach (var entry in displayEntries)
                {
                    var bg = isAlt ? BackgroundLight : "#ffffff";
                    table.Cell().Background(bg).Padding(3).Text(entry.ProjectName).FontSize(9).FontColor(TextDark);
                    table.Cell().Background(bg).Padding(3).Text(FormatStatus(entry.Status)).FontSize(9).FontColor(TextDark);
                    table.Cell().Background(bg).Padding(3).AlignRight().Text(entry.EstimatedHours.ToString("N2")).FontSize(9).FontColor(TextDark);
                    table.Cell().Background(bg).Padding(3).AlignRight().Text(entry.ActualHours?.ToString("N2") ?? "-").FontSize(9).FontColor(TextDark);
                    table.Cell().Background(bg).Padding(3).Text(entry.RequestedAt.ToString("yyyy-MM-dd")).FontSize(9).FontColor(TextDark);
                    isAlt = !isAlt;
                }

                if (emp.Entries.Count > 50)
                {
                    table.Cell().ColumnSpan(5).Padding(5).AlignCenter()
                        .Text($"Showing 50 of {emp.Entries.Count} entries.")
                        .FontSize(8).FontColor(TextLight).Italic();
                }
            });
        });
    }

    // ==================== Projects Report ====================

    public Task<byte[]> ExportProjectsReportAsync(
        ProjectsReportResponseDto report,
        CancellationToken cancellationToken = default)
    {
        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(40);
                page.DefaultTextStyle(x => x.FontSize(10));

                page.Header().Element(c => ComposeHeader(c, "Projects Report", report.Period,
                    report.StartDate, report.EndDate, report.GeneratedAt));
                page.Content().Element(c => ComposeProjectsContent(c, report));
                page.Footer().Element(ComposeFooter);
            });
        });

        var bytes = document.GeneratePdf();
        return Task.FromResult(bytes);
    }

    private void ComposeProjectsContent(IContainer container, ProjectsReportResponseDto report)
    {
        container.Column(column =>
        {
            column.Item().PaddingBottom(20).Element(c => ComposeProjectsSummaryCards(c, report.Summary));

            column.Item().PaddingBottom(5).Text("Projects Overview").Bold().FontSize(12).FontColor(TextDark);
            column.Item().PaddingBottom(15).Element(c => ComposeProjectsOverviewTable(c, report.Entries));

            if (report.Entries.Any(e => e.TopContributors.Count > 0))
            {
                column.Item().PaddingBottom(10)
                    .Text("Project Details").Bold().FontSize(12).FontColor(TextDark);

                foreach (var project in report.Entries)
                {
                    column.Item().EnsureSpace(80).Element(c => ComposeProjectDetailSection(c, project));
                }
            }
        });
    }

    private void ComposeProjectsOverviewTable(IContainer container, List<ProjectsReportEntryDto> entries)
    {
        container.Table(table =>
        {
            table.ColumnsDefinition(columns =>
            {
                columns.RelativeColumn(1.5f); // Code
                columns.RelativeColumn(2.5f); // Name
                columns.RelativeColumn(1.5f); // PM
                columns.RelativeColumn(1);    // Status
                columns.RelativeColumn(1);    // Team
                columns.RelativeColumn(1.2f); // Hours
                columns.RelativeColumn(1);    // OT Req
                columns.RelativeColumn(1.2f); // OT Hours
            });

            table.Header(header =>
            {
                header.Cell().Background(PrimaryColor).Padding(5).Text("Code").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).Text("Project Name").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).Text("PM").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).Text("Status").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Team").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("Hours").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("OT Req").Bold().FontColor(Colors.White);
                header.Cell().Background(PrimaryColor).Padding(5).AlignRight().Text("OT Hours").Bold().FontColor(Colors.White);
            });

            var isAlternate = false;
            foreach (var entry in entries)
            {
                var bgColor = isAlternate ? BackgroundLight : "#ffffff";
                var textColor = entry.IsActive ? TextDark : TextLight;

                table.Cell().Background(bgColor).Padding(5).Text(entry.ProjectId).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).Text(entry.ProjectName).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).Text(entry.PMName ?? "-").FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).Text(entry.IsActive ? "Active" : "Archived").FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(entry.TeamMemberCount.ToString()).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(entry.TotalHoursWorked.ToString("N2")).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(entry.OvertimeRequestCount.ToString()).FontColor(textColor);
                table.Cell().Background(bgColor).Padding(5).AlignRight().Text(entry.TotalOvertimeHours.ToString("N2")).FontColor(textColor);

                isAlternate = !isAlternate;
            }
        });
    }

    private void ComposeProjectDetailSection(IContainer container, ProjectsReportEntryDto project)
    {
        container.ShowEntire().Column(column =>
        {
            // Project name header with accent bar
            column.Item().PaddingBottom(4).Row(row =>
            {
                row.ConstantItem(4).Background(PrimaryColor);
                row.ConstantItem(8);
                row.RelativeItem().Column(col =>
                {
                    col.Item().Text($"{project.ProjectId} \u2014 {project.ProjectName}")
                        .Bold().FontSize(11).FontColor(PrimaryColor);
                    col.Item().Text($"PM: {project.PMName ?? "N/A"} \u2022 {(project.IsActive ? "Active" : "Archived")} \u2022 {project.TotalHoursWorked:N2} hours \u2022 {project.TeamMemberCount} member(s)")
                        .FontSize(8).FontColor(TextLight);
                });
            });

            // Top contributors table
            if (project.TopContributors.Count > 0)
            {
                column.Item().PaddingLeft(12).PaddingBottom(8).Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.RelativeColumn(3);
                        columns.RelativeColumn(1.2f);
                    });

                    table.Header(header =>
                    {
                        header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                            .Text("Team Member").Bold().FontSize(9).FontColor(TextDark);
                        header.Cell().BorderBottom(1).BorderColor(PrimaryColor).Padding(3)
                            .AlignRight().Text("Hours").Bold().FontSize(9).FontColor(TextDark);
                    });

                    var isAlt = false;
                    foreach (var contributor in project.TopContributors.OrderByDescending(c => c.Hours))
                    {
                        var bg = isAlt ? BackgroundLight : "#ffffff";
                        table.Cell().Background(bg).Padding(3).Text(contributor.UserName).FontSize(9).FontColor(TextDark);
                        table.Cell().Background(bg).Padding(3).AlignRight().Text(contributor.Hours.ToString("N2")).FontSize(9).FontColor(TextDark);
                        isAlt = !isAlt;
                    }
                });
            }
        });
    }

    private void ComposeProjectsSummaryCards(IContainer container, ProjectsReportSummaryDto summary)
    {
        container.Row(row =>
        {
            row.Spacing(10);
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Total Projects", summary.TotalProjects.ToString()));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Active Projects", summary.ActiveProjects.ToString()));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Team Members", summary.TotalTeamMembers.ToString()));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Hours Worked", summary.TotalHoursWorked.ToString("N2")));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "OT Hours", summary.TotalOvertimeHours.ToString("N2")));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Avg/Project", summary.AverageHoursPerProject.ToString("N2")));
        });
    }

    // ==================== Shared Components ====================

    private void ComposeHeader(IContainer container, string reportTitle, string period,
        DateTime startDate, DateTime endDate, DateTime generatedAt)
    {
        container.Column(column =>
        {
            column.Item().Row(row =>
            {
                row.RelativeItem().Row(innerRow =>
                {
                    if (_logoBytes != null)
                    {
                        innerRow.ConstantItem(50).Height(50).Image(_logoBytes);
                        innerRow.ConstantItem(10);
                    }

                    innerRow.RelativeItem().AlignMiddle().Column(col =>
                    {
                        col.Item()
                            .Text("TimeManagement")
                            .Bold()
                            .FontSize(20)
                            .FontColor(PrimaryColor);

                        col.Item()
                            .Text(reportTitle)
                            .FontSize(14)
                            .FontColor(TextDark);
                    });
                });

                row.RelativeItem().AlignRight().AlignMiddle().Column(col =>
                {
                    col.Item().Text($"Period: {period}").FontSize(9).FontColor(TextLight);
                    col.Item().Text($"{startDate:yyyy-MM-dd} to {endDate:yyyy-MM-dd}").FontSize(9).FontColor(TextLight);
                    col.Item().Text($"Generated: {generatedAt:yyyy-MM-dd HH:mm}").FontSize(9).FontColor(TextLight);
                });
            });

            column.Item().PaddingVertical(10).LineHorizontal(1).LineColor(PrimaryColor);
        });
    }

    private void ComposeSummaryCards(IContainer container, HoursWorkedSummaryDto summary)
    {
        container.Row(row =>
        {
            row.Spacing(10);
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Total Hours", summary.TotalHours.ToString("N2")));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Employees", summary.TotalEmployees.ToString()));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Projects", summary.TotalProjects.ToString()));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Avg/Employee", summary.AverageHoursPerEmployee.ToString("N2")));
        });
    }

    private void ComposeSummaryCard(IContainer container, string label, string value)
    {
        container
            .Background(BackgroundLight)
            .Border(1)
            .BorderColor(PrimaryColor)
            .Padding(10)
            .Column(col =>
            {
                col.Item().AlignCenter().Text(value).Bold().FontSize(16).FontColor(PrimaryColor);
                col.Item().AlignCenter().Text(label).FontSize(9).FontColor(TextLight);
            });
    }

    private void ComposeOvertimeSummaryCards(IContainer container, OvertimeReportSummaryDto summary)
    {
        container.Row(row =>
        {
            row.Spacing(10);
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Total Requests", summary.TotalRequests.ToString()));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Approval Rate", $"{summary.ApprovalRate:N1}%"));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Approved Hours", summary.TotalApprovedHours.ToString("N2")));
            row.RelativeItem().Element(c => ComposeSummaryCard(c, "Avg Turnaround", $"{summary.AverageTurnaroundDays:N1} days"));
        });
    }

    private void ComposeFooter(IContainer container)
    {
        container.Row(row =>
        {
            row.RelativeItem().Text(text =>
            {
                text.DefaultTextStyle(x => x.FontSize(8).FontColor(TextLight));
                text.Span("Page ");
                text.CurrentPageNumber();
                text.Span(" of ");
                text.TotalPages();
            });

            row.RelativeItem().AlignRight().Text("TimeManagement System")
                .FontSize(8).FontColor(TextLight);
        });
    }

    private static string FormatStatus(string status) => status switch
    {
        "ApprovedGM" => "Approved",
        "DeniedPM" => "Denied (PM)",
        "DeniedGM" => "Denied (GM)",
        "PendingPM" => "Pending PM",
        "PendingGM" => "Pending GM",
        "ApprovedPM" => "Approved PM",
        _ => status
    };

    // ==================== Helper types ====================

    private class EmployeeGroup
    {
        public string UserName { get; set; } = string.Empty;
        public string UserRole { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public List<HoursWorkedEntryDto> Entries { get; set; } = new();
        public decimal TotalHours { get; set; }
        public int ProjectCount { get; set; }
    }

    private class OvertimeEmployeeGroup
    {
        public string RequesterName { get; set; } = string.Empty;
        public List<OvertimeReportEntryDto> Entries { get; set; } = new();
        public int PendingCount { get; set; }
        public int ApprovedCount { get; set; }
        public int DeniedCount { get; set; }
        public decimal TotalEstimated { get; set; }
        public decimal TotalApproved { get; set; }
    }
}
