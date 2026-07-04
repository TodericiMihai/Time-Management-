using FluentValidation;
using OvertimeRequest.Api.DTOs.Hierarchy;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for CreateReportingLineDto
/// </summary>
public class CreateReportingLineDtoValidator : AbstractValidator<CreateReportingLineDto>
{
    public CreateReportingLineDtoValidator()
    {
        RuleFor(x => x.ReporterId)
            .GreaterThan(0)
            .WithMessage("ReporterId must be greater than 0");

        RuleFor(x => x.ManagerId)
            .GreaterThan(0)
            .WithMessage("ManagerId must be greater than 0");

        RuleFor(x => x.ReporterId)
            .NotEqual(x => x.ManagerId)
            .WithMessage("Reporter cannot be their own manager");

        RuleFor(x => x.ManagerRole)
            .NotEmpty()
            .WithMessage("ManagerRole is required")
            .Must(role => new[] { "PM", "GM" }.Contains(role))
            .WithMessage("ManagerRole must be either 'PM' or 'GM'");
    }
}
