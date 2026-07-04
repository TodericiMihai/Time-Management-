using FluentValidation;
using OvertimeRequest.Api.DTOs.Requests;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for UpdateActualHoursDto
/// </summary>
public class UpdateActualHoursDtoValidator : AbstractValidator<UpdateActualHoursDto>
{
    public UpdateActualHoursDtoValidator()
    {
        RuleFor(x => x.ActualHours)
            .GreaterThanOrEqualTo(0)
            .WithMessage("ActualHours must be greater than or equal to 0")
            .LessThanOrEqualTo(999.99m)
            .WithMessage("ActualHours cannot exceed 999.99");
    }
}
