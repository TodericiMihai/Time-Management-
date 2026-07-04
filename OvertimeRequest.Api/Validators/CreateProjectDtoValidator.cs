using FluentValidation;
using OvertimeRequest.Api.DTOs.Projects;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for CreateProjectDto
/// </summary>
public class CreateProjectDtoValidator : AbstractValidator<CreateProjectDto>
{
    public CreateProjectDtoValidator()
    {
        RuleFor(x => x.ProjectCode)
            .NotEmpty().WithMessage("Project code is required")
            .MaximumLength(ProjectCode).WithMessage($"Project code cannot exceed {ProjectCode} characters");

        RuleFor(x => x.ProjectDescription)
            .NotEmpty().WithMessage("Project description is required")
            .MaximumLength(ProjectDescription).WithMessage($"Project description cannot exceed {ProjectDescription} characters");

        RuleFor(x => x.ProjectType)
            .MaximumLength(ProjectType).WithMessage($"Project type cannot exceed {ProjectType} characters")
            .When(x => !string.IsNullOrEmpty(x.ProjectType));

        RuleFor(x => x.Location)
            .MaximumLength(Location).WithMessage($"Location cannot exceed {Location} characters")
            .When(x => !string.IsNullOrEmpty(x.Location));

        RuleFor(x => x.EndDate)
            .GreaterThanOrEqualTo(x => x.StartDate)
            .When(x => x.StartDate.HasValue && x.EndDate.HasValue)
            .WithMessage("End date must be after or equal to start date");
    }
}
