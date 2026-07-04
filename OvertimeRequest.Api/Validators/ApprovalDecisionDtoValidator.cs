using FluentValidation;
using OvertimeRequest.Api.DTOs.Requests;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for ApprovalDecisionDto
/// </summary>
public class ApprovalDecisionDtoValidator : AbstractValidator<ApprovalDecisionDto>
{
    public ApprovalDecisionDtoValidator()
    {
        RuleFor(x => x.Reason)
            .NotEmpty()
            .WithMessage("Reason is required for approval/denial decision")
            .MaximumLength(PMReason)
            .WithMessage($"Reason cannot exceed {PMReason} characters");

        RuleFor(x => x.ActualHours)
            .GreaterThanOrEqualTo(0)
            .WithMessage("ActualHours must be greater than or equal to 0")
            .LessThanOrEqualTo(999.99m)
            .WithMessage("ActualHours cannot exceed 999.99")
            .When(x => x.ActualHours.HasValue);
    }
}
