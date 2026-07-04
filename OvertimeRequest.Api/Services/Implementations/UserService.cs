using AutoMapper;
using Microsoft.EntityFrameworkCore;
using OvertimeRequest.Api.DTOs.Users;
using OvertimeRequest.Api.Services.Interfaces;
using OvertimeRequest.DataAccess;
using OvertimeRequest.DataAccess.Entities.Users;

namespace OvertimeRequest.Api.Services.Implementations;

public class UserService : IUserService
{
    private readonly OvertimeDbContext _context;
    private readonly IMapper _mapper;

    public UserService(OvertimeDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<UserResponseDto> CreateAsync(CreateUserDto dto)
    {
        // Check if user with same EntraObjectId already exists (only if provided)
        if (!string.IsNullOrEmpty(dto.EntraObjectId) && await ExistsByEntraObjectIdAsync(dto.EntraObjectId))
        {
            throw new InvalidOperationException($"User with EntraObjectId '{dto.EntraObjectId}' already exists");
        }

        // Check if user with same UPN already exists
        if (await ExistsByUPNAsync(dto.UPN))
        {
            throw new InvalidOperationException($"User with UPN '{dto.UPN}' already exists");
        }

        var user = _mapper.Map<User>(dto);

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return _mapper.Map<UserResponseDto>(user);
    }

    public async Task<UserResponseDto?> GetByIdAsync(int id)
    {
        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == id);

        return user == null ? null : _mapper.Map<UserResponseDto>(user);
    }

    public async Task<List<UserResponseDto>> GetAllAsync()
    {
        var users = await _context.Users
            .AsNoTracking()
            .OrderBy(u => u.DisplayName)
            .ToListAsync();

        return _mapper.Map<List<UserResponseDto>>(users);
    }

    public async Task<UserResponseDto> UpdateAsync(int id, UpdateUserDto dto)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
        {
            throw new KeyNotFoundException($"User with ID {id} not found");
        }

        // Update only provided fields
        if (dto.DisplayName != null)
            user.DisplayName = dto.DisplayName;

        if (dto.Role != null)
        {
            if (Enum.TryParse<UserRole>(dto.Role, out var role))
            {
                user.Role = role;
            }
            else
            {
                throw new ArgumentException($"Invalid role: {dto.Role}");
            }
        }

        if (dto.IsActive.HasValue)
            user.IsActive = dto.IsActive.Value;

        if (dto.CanAccessStatistics.HasValue)
            user.CanAccessStatistics = dto.CanAccessStatistics.Value;

        if (dto.CanFinalApproveOvertime.HasValue)
            user.CanFinalApproveOvertime = dto.CanFinalApproveOvertime.Value;

        await _context.SaveChangesAsync();

        return _mapper.Map<UserResponseDto>(user);
    }

    public async Task<UserResponseDto?> GetByEntraObjectIdAsync(string entraObjectId)
    {
        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.EntraObjectId == entraObjectId);

        return user == null ? null : _mapper.Map<UserResponseDto>(user);
    }

    public async Task<bool> ExistsByEntraObjectIdAsync(string? entraObjectId)
    {
        if (string.IsNullOrEmpty(entraObjectId))
            return false;

        return await _context.Users
            .AnyAsync(u => u.EntraObjectId == entraObjectId);
    }

    public async Task<bool> ExistsByUPNAsync(string upn)
    {
        return await _context.Users
            .AnyAsync(u => u.UPN == upn);
    }

    public async Task<List<UserResponseDto>> GetUsersByRoleAsync(UserRole role)
    {
        var users = await _context.Users
            .AsNoTracking()
            .Where(u => u.Role == role && u.IsActive)
            .OrderBy(u => u.DisplayName)
            .ToListAsync();

        return _mapper.Map<List<UserResponseDto>>(users);
    }
}
