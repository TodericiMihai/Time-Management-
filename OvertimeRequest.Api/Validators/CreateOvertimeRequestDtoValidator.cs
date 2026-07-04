using FluentValidation;
using OvertimeRequest.Api.DTOs.Requests;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for CreateOvertimeRequestDto
/// Performs synchronous validation only
/// Async validations (like project existence) are handled in the service layer
/// Follows Single Responsibility Principle - focused on data format validation
/// </summary>
public class CreateOvertimeRequestDtoValidator : AbstractValidator<CreateOvertimeRequestDto>
{
    public CreateOvertimeRequestDtoValidator()
    {
        RuleFor(x => x.RequesterId)
            .GreaterThan(0)
            .WithMessage("RequesterId must be greater than 0");

        RuleFor(x => x.ProjectId)
            .NotEmpty()
            .WithMessage("ProjectId is required")
            .MaximumLength(ProjectId)
            .WithMessage($"ProjectId cannot exceed {ProjectId} characters");
        // Note: Project existence validation moved to service layer
        // to avoid async validation issues with ASP.NET pipeline

        // ProjectName is optional - will be auto-filled from Projects API
        RuleFor(x => x.ProjectName)
            .MaximumLength(ProjectName)
            .WithMessage($"ProjectName cannot exceed {ProjectName} characters");

        RuleFor(x => x.UserReason)
            .NotEmpty()
            .WithMessage("UserReason is required")
            .MaximumLength(UserReason)
            .WithMessage($"UserReason cannot exceed {UserReason} characters");

        RuleFor(x => x.EstimatedHours)
            .GreaterThan(0)
            .WithMessage("EstimatedHours must be greater than 0")
            .LessThanOrEqualTo(999.99m)
            .WithMessage("EstimatedHours cannot exceed 999.99");

        RuleFor(x => x.ActualHours)
            .GreaterThan(0)
            .WithMessage("ActualHours must be greater than 0")
            .LessThanOrEqualTo(999.99m)
            .WithMessage("ActualHours cannot exceed 999.99")
            .When(x => x.ActualHours.HasValue);
    }
}
