using FluentValidation;
using OvertimeRequest.Api.DTOs.Hierarchy;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for BulkCreateReportingLineDto
/// Follows Single Responsibility Principle - focused on validation only
/// </summary>
public class BulkCreateReportingLineDtoValidator : AbstractValidator<BulkCreateReportingLineDto>
{
    public BulkCreateReportingLineDtoValidator()
    {
        RuleFor(x => x.ReporterIds)
            .NotEmpty()
            .WithMessage("At least one reporter must be selected");

        RuleFor(x => x.ReporterIds)
            .Must(ids => ids.All(id => id > 0))
            .WithMessage("All reporter IDs must be greater than 0");

        RuleFor(x => x.ReporterIds)
            .Must(ids => ids.Distinct().Count() == ids.Count)
            .WithMessage("Reporter IDs must be unique (no duplicates)");

        RuleFor(x => x.ManagerId)
            .GreaterThan(0)
            .WithMessage("Manager ID must be greater than 0");

        RuleFor(x => x.GMId)
            .GreaterThan(0)
            .WithMessage("GM ID must be greater than 0");

        RuleFor(x => x.ReporterIds)
            .Must((dto, reporterIds) => !reporterIds.Contains(dto.ManagerId))
            .WithMessage("Reporters cannot include the manager");

        RuleFor(x => x.ReporterIds)
            .Must((dto, reporterIds) => !reporterIds.Contains(dto.GMId))
            .WithMessage("Reporters cannot include the GM");

        RuleFor(x => x.ManagerId)
            .Must((dto, managerId) => managerId != dto.GMId || dto.ManagerRole == "GM")
            .WithMessage("When ManagerRole is PM, ManagerId must be different from GMId");

        RuleFor(x => x.ManagerRole)
            .NotEmpty()
            .WithMessage("Manager role is required");

        RuleFor(x => x.ProjectId)
            .NotEmpty()
            .WithMessage("Project ID is required")
            .MaximumLength(50)
            .WithMessage("Project ID cannot exceed 50 characters");
    }
}
