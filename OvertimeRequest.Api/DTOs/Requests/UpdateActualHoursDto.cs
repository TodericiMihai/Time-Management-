namespace OvertimeRequest.Api.DTOs.Requests;

/// <summary>
/// DTO for updating actual hours
/// </summary>
public class UpdateActualHoursDto
{
    /// <summary>
    /// Actual hours worked
    /// </summary>
    public decimal ActualHours { get; set; }
}
