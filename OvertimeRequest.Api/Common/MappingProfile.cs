using AutoMapper;
using OvertimeRequest.Api.DTOs.Hierarchy;
using OvertimeRequest.Api.DTOs.Requests;
using OvertimeRequest.Api.DTOs.Users;
using OvertimeRequest.DataAccess.Entities.Users;
using OvertimeRequestEntity = OvertimeRequest.DataAccess.Entities.Requests.OvertimeRequest;

namespace OvertimeRequest.Api.Common;

public class MappingProfile : Profile
{
    public MappingProfile()
    {
        // User mappings
        CreateMap<User, UserResponseDto>()
            .ForMember(dest => dest.Role, opt => opt.MapFrom(src => src.Role.ToString()));

        CreateMap<CreateUserDto, User>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.IsActive, opt => opt.MapFrom(src => true))
            .ForMember(dest => dest.Role, opt => opt.MapFrom(src => Enum.Parse<UserRole>(src.Role)));

        CreateMap<UpdateUserDto, User>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.EntraObjectId, opt => opt.Ignore())
            .ForMember(dest => dest.UPN, opt => opt.Ignore())
            .ForAllMembers(opts => opts.Condition((src, dest, srcMember) => srcMember != null));

        // OvertimeRequest mappings
        CreateMap<OvertimeRequestEntity, OvertimeRequestResponseDto>()
            .ForMember(dest => dest.Status, opt => opt.MapFrom(src => src.Status.ToString()))
            .ForMember(dest => dest.Requester, opt => opt.MapFrom(src => src.Requester))
            .ForMember(dest => dest.PM, opt => opt.MapFrom(src => src.PM))
            .ForMember(dest => dest.GM, opt => opt.MapFrom(src => src.GM));

        CreateMap<CreateOvertimeRequestDto, OvertimeRequestEntity>()
            .ForMember(dest => dest.Id, opt => opt.Ignore())
            .ForMember(dest => dest.Status, opt => opt.Ignore())
            .ForMember(dest => dest.RequestedAt, opt => opt.Ignore())
            .ForMember(dest => dest.PMDecisionAt, opt => opt.Ignore())
            .ForMember(dest => dest.GMDecisionAt, opt => opt.Ignore())
            .ForMember(dest => dest.PMReason, opt => opt.Ignore())
            .ForMember(dest => dest.GMReason, opt => opt.Ignore())
            .ForMember(dest => dest.PMId, opt => opt.Ignore())
            .ForMember(dest => dest.GMId, opt => opt.MapFrom(src => src.GMId))
            .ForMember(dest => dest.Version, opt => opt.Ignore())
            .ForMember(dest => dest.LastUpdatedAt, opt => opt.Ignore())
            .ForMember(dest => dest.Requester, opt => opt.Ignore())
            .ForMember(dest => dest.PM, opt => opt.Ignore())
            .ForMember(dest => dest.GM, opt => opt.Ignore());

        // ReportingLine mappings
        CreateMap<ReportingLine, ReportingLineResponseDto>()
            .ForMember(dest => dest.ManagerRole, opt => opt.MapFrom(src => src.ManagerRole.ToString()))
            .ForMember(dest => dest.Reporter, opt => opt.MapFrom(src => src.Reporter))
            .ForMember(dest => dest.Manager, opt => opt.MapFrom(src => src.Manager));
    }
}
