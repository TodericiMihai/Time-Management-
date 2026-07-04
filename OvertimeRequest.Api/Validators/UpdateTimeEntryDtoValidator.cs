using FluentValidation;
using OvertimeRequest.Api.DTOs.TimeTracking;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for UpdateTimeEntryDto
/// </summary>
public class UpdateTimeEntryDtoValidator : AbstractValidator<UpdateTimeEntryDto>
{
    public UpdateTimeEntryDtoValidator()
    {
        RuleFor(x => x.Hours)
            .GreaterThan(0).WithMessage("Hours must be greater than 0")
            .LessThanOrEqualTo(24).WithMessage("Hours cannot exceed 24 per day");

        RuleFor(x => x.Notes)
            .MaximumLength(Notes).WithMessage($"Notes cannot exceed {Notes} characters");
    }
}
