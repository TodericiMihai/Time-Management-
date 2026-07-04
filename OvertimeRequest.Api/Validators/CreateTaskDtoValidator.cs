using FluentValidation;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.DataAccess.Entities.TimeTracking;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for CreateTaskDto
/// </summary>
public class CreateTaskDtoValidator : AbstractValidator<CreateTaskDto>
{
    public CreateTaskDtoValidator()
    {
        RuleFor(x => x.ProjectId)
            .NotEmpty().WithMessage("Project ID is required")
            .MaximumLength(ProjectId).WithMessage($"Project ID cannot exceed {ProjectId} characters");

        RuleFor(x => x.TaskName)
            .NotEmpty().WithMessage("Task name is required")
            .MaximumLength(TaskName).WithMessage($"Task name cannot exceed {TaskName} characters");

        RuleFor(x => x.Description)
            .MaximumLength(TaskDescription).WithMessage($"Description cannot exceed {TaskDescription} characters");

        RuleFor(x => x.StartDate)
            .NotEmpty().WithMessage("Start date is required");

        RuleFor(x => x.EndDate)
            .NotEmpty().WithMessage("End date is required")
            .GreaterThanOrEqualTo(x => x.StartDate)
            .WithMessage("End date must be after or equal to start date");

        RuleFor(x => x.EstimatedHours)
            .GreaterThan(0).WithMessage("Estimated hours must be greater than 0")
            .LessThanOrEqualTo(999999.99m).WithMessage("Estimated hours cannot exceed 999999.99");

        RuleFor(x => x.Status)
            .IsInEnum()
            .When(x => x.Status.HasValue)
            .WithMessage("Invalid task status.");

        RuleFor(x => x.Priority)
            .IsInEnum()
            .When(x => x.Priority.HasValue)
            .WithMessage("Invalid task priority.");
    }
}
