using FluentValidation;
using OvertimeRequest.Api.DTOs.Users;
using static OvertimeRequest.DataAccess.Common.CharacterLimits;

namespace OvertimeRequest.Api.Validators;

public class UpdateUserDtoValidator : AbstractValidator<UpdateUserDto>
{
    public UpdateUserDtoValidator()
    {
        RuleFor(x => x.DisplayName)
            .MaximumLength(DisplayName).WithMessage($"DisplayName cannot exceed {DisplayName} characters")
            .When(x => x.DisplayName != null);

        RuleFor(x => x.Role)
            .Must(role => new[] { "User", "PM", "GM", "Admin" }.Contains(role!))
            .WithMessage("Role must be one of: User, PM, GM, Admin")
            .When(x => x.Role != null);
    }
}
