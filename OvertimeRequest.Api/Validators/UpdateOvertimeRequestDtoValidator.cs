using FluentValidation;
using OvertimeRequest.Api.DTOs.Requests;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for UpdateOvertimeRequestDto
/// </summary>
public class UpdateOvertimeRequestDtoValidator : AbstractValidator<UpdateOvertimeRequestDto>
{
    public UpdateOvertimeRequestDtoValidator()
    {
        RuleFor(x => x.UserReason)
            .MaximumLength(UserReason)
            .WithMessage($"UserReason cannot exceed {UserReason} characters")
            .When(x => !string.IsNullOrEmpty(x.UserReason));

        RuleFor(x => x.EstimatedHours)
            .GreaterThan(0)
            .WithMessage("EstimatedHours must be greater than 0")
            .LessThanOrEqualTo(999.99m)
            .WithMessage("EstimatedHours cannot exceed 999.99")
            .When(x => x.EstimatedHours.HasValue);

        RuleFor(x => x.ActualHours)
            .GreaterThan(0)
            .WithMessage("ActualHours must be greater than 0")
            .LessThanOrEqualTo(999.99m)
            .WithMessage("ActualHours cannot exceed 999.99")
            .When(x => x.ActualHours.HasValue);
    }
}
