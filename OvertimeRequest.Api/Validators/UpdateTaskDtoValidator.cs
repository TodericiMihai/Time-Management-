using FluentValidation;
using OvertimeRequest.Api.DTOs.TimeTracking;
using OvertimeRequest.DataAccess.Entities.TimeTracking;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

/// <summary>
/// Validator for UpdateTaskDto
/// </summary>
public class UpdateTaskDtoValidator : AbstractValidator<UpdateTaskDto>
{
    public UpdateTaskDtoValidator()
    {
        // TaskName validation only when provided
        RuleFor(x => x.TaskName)
            .NotEmpty().WithMessage("Task name cannot be empty")
            .MaximumLength(TaskName).WithMessage($"Task name cannot exceed {TaskName} characters")
            .When(x => x.TaskName != null);

        RuleFor(x => x.Description)
            .MaximumLength(TaskDescription).WithMessage($"Description cannot exceed {TaskDescription} characters")
            .When(x => x.Description != null);

        // Date validation only when both dates are provided
        RuleFor(x => x.EndDate)
            .GreaterThanOrEqualTo(x => x.StartDate!.Value)
            .WithMessage("End date must be after or equal to start date")
            .When(x => x.StartDate.HasValue && x.EndDate.HasValue);

        // EstimatedHours validation only when provided
        RuleFor(x => x.EstimatedHours)
            .GreaterThan(0).WithMessage("Estimated hours must be greater than 0")
            .LessThanOrEqualTo(999999.99m).WithMessage("Estimated hours cannot exceed 999999.99")
            .When(x => x.EstimatedHours.HasValue);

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
