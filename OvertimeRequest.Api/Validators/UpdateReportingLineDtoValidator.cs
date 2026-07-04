using FluentValidation;
using OvertimeRequest.Api.DTOs.Hierarchy;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for UpdateReportingLineDto
/// </summary>
public class UpdateReportingLineDtoValidator : AbstractValidator<UpdateReportingLineDto>
{
    public UpdateReportingLineDtoValidator()
    {
        RuleFor(x => x.ManagerId)
            .GreaterThan(0)
            .WithMessage("ManagerId must be greater than 0")
            .When(x => x.ManagerId.HasValue);

        RuleFor(x => x.ManagerRole)
            .Must(role => new[] { "PM", "GM" }.Contains(role!))
            .WithMessage("ManagerRole must be either 'PM' or 'GM'")
            .When(x => !string.IsNullOrEmpty(x.ManagerRole));
    }
}
