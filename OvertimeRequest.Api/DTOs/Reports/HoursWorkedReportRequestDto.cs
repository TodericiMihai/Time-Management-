namespace OvertimeRequest.Api.DTOs.Reports;

public class HoursWorkedReportRequestDto
{
    public string Period { get; set; } = "month";  // "day" | "week" | "month" | "year"
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int? UserId { get; set; }
    public List<int>? UserIds { get; set; }
    public string? Role { get; set; }              // "User" | "PM" | "GM" | "All"
    public string? ProjectId { get; set; }         // Project code
    public List<string>? ProjectIds { get; set; }
}
