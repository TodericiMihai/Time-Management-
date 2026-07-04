using FluentValidation;
using OvertimeRequest.Api.DTOs.Users;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

public class CreateUserDtoValidator : AbstractValidator<CreateUserDto>
{
    public CreateUserDtoValidator()
    {
        RuleFor(x => x.EntraObjectId)
            .MaximumLength(EntraObjectId).WithMessage($"EntraObjectId cannot exceed {EntraObjectId} characters")
            .When(x => !string.IsNullOrEmpty(x.EntraObjectId));

        RuleFor(x => x.UPN)
            .NotEmpty().WithMessage("UPN is required")
            .EmailAddress().WithMessage("UPN must be a valid email address")
            .MaximumLength(Upn).WithMessage($"UPN cannot exceed {Upn} characters");

        RuleFor(x => x.DisplayName)
            .NotEmpty().WithMessage("DisplayName is required")
            .MaximumLength(DisplayName).WithMessage($"DisplayName cannot exceed {DisplayName} characters");

        RuleFor(x => x.Role)
            .NotEmpty().WithMessage("Role is required")
            .Must(role => new[] { "User", "PM", "GM", "Admin" }.Contains(role))
            .WithMessage("Role must be one of: User, PM, GM, Admin");
    }
}
