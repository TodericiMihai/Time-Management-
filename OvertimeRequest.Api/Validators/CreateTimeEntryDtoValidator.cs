using FluentValidation;
using OvertimeRequest.Api.DTOs.TimeTracking;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for CreateTimeEntryDto
/// </summary>
public class CreateTimeEntryDtoValidator : AbstractValidator<CreateTimeEntryDto>
{
    public CreateTimeEntryDtoValidator()
    {
        RuleFor(x => x.TaskId)
            .GreaterThan(0).WithMessage("Valid Task ID is required");

        RuleFor(x => x.Date)
            .NotEmpty().WithMessage("Date is required")
            .LessThanOrEqualTo(DateTime.UtcNow.Date).WithMessage("Cannot log time for future dates");

        RuleFor(x => x.Hours)
            .GreaterThan(0).WithMessage("Hours must be greater than 0")
            .LessThanOrEqualTo(24).WithMessage("Hours cannot exceed 24 per day");

        RuleFor(x => x.Notes)
            .MaximumLength(Notes).WithMessage($"Notes cannot exceed {Notes} characters");
    }
}
