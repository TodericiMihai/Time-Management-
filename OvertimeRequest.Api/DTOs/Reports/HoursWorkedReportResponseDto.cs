namespace OvertimeRequest.Api.DTOs.Reports;

public class HoursWorkedReportResponseDto
{
    public string Period { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public DateTime GeneratedAt { get; set; }
    public HoursWorkedSummaryDto Summary { get; set; } = new();
    public List<HoursWorkedEntryDto> Entries { get; set; } = new();
    public HoursWorkedChartDataDto ChartData { get; set; } = new();
    /// <summary>
    /// Tablet attendance total hours per employee for the report period
    /// </summary>
    public List<UserAttendanceHoursDto> AttendanceSummary { get; set; } = new();
}

public class HoursWorkedSummaryDto
{
    public decimal TotalHours { get; set; }
    public int TotalEmployees { get; set; }
    public int TotalProjects { get; set; }
    public decimal AverageHoursPerEmployee { get; set; }
}

public class HoursWorkedEntryDto
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string UserRole { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public string? ProjectId { get; set; }
    public string? ProjectName { get; set; }
    public string PeriodLabel { get; set; } = string.Empty;
    public DateTime PeriodStart { get; set; }
    public decimal TotalHours { get; set; }
}

public class HoursWorkedChartDataDto
{
    public List<RoleHoursDto> HoursByRole { get; set; } = new();
    public List<TimeSeriesPointDto> HoursOverTime { get; set; } = new();
    public List<EmployeeHoursDto> TopEmployees { get; set; } = new();
    public List<ProjectHoursDto> TopProjects { get; set; } = new();
}

public class RoleHoursDto
{
    public string Role { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
    public int EmployeeCount { get; set; }
}

public class TimeSeriesPointDto
{
    public string Label { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public decimal TotalHours { get; set; }
}

public class EmployeeHoursDto
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
}

public class ProjectHoursDto
{
    public string ProjectId { get; set; } = string.Empty;
    public string ProjectName { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
    public int EmployeeCount { get; set; }
}

public class EmployeeDailyHoursDto
{
    public int UserId { get; set; }
    public DateTime Date { get; set; }
    public decimal TotalHours { get; set; }
}

public class UserAttendanceHoursDto
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public decimal TotalHours { get; set; }
}
