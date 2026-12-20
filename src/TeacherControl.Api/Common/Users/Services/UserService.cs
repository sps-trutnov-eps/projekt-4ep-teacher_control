using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Common.Users.Models;
using TeacherControl.Api.Data;

namespace TeacherControl.Api.Common.Users.Services;

/// <summary>
///     Společná data o uživatelích. Přihlášeného uživatele vrací <c>GET /api/auth/me</c> (feature Login);
///     tady jsou profily ostatních uživatelů a seznam uživatelů pro administraci.
/// </summary>
public class UserService
{
    private readonly AppDbContext _context;

    public UserService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<UserProfileDto?> GetUserProfile(string userId, CancellationToken cancellationToken)
    {
        var user = await _context.Users.AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.UserName,
                u.TeacherId,
                u.FinishedBingoCount
            })
            .FirstOrDefaultAsync(cancellationToken);
        if (user is null)
        {
            return null;
        }

        var roles = await GetRoles([user.Id], cancellationToken);
        return new UserProfileDto
        {
            Id = user.Id,
            DisplayName = GetPublicDisplayName(user.FullName, user.UserName),
            TeacherId = user.TeacherId,
            FinishedBingoCount = user.FinishedBingoCount,
            Roles = UserRoles.ToApiRoles(roles[user.Id], user.TeacherId)
        };
    }

    public async Task<UserListDto> GetUsers(
        int pageNumber, int pageSize, string? search, CancellationToken cancellationToken)
    {
        var query = _context.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(u => (u.Email != null && u.Email.ToLower().Contains(term))
                                     || (u.FullName != null && u.FullName.ToLower().Contains(term))
                                     || (u.UserName != null && u.UserName.ToLower().Contains(term)));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var users = await query
            .OrderBy(u => u.Email)
            .ThenBy(u => u.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);
        var roles = await GetRoles(users.Select(u => u.Id).ToList(), cancellationToken);

        return new UserListDto
        {
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = totalCount,
            Users = users.Select(u => new UserAdminDto
            {
                Id = u.Id,
                DisplayName = u.FullName ?? u.UserName ?? u.Email ?? UserRoles.ApiStudent,
                Email = u.Email,
                EmailConfirmed = u.EmailConfirmed,
                TeacherId = u.TeacherId,
                FinishedBingoCount = u.FinishedBingoCount,
                Roles = UserRoles.ToApiRoles(roles[u.Id], u.TeacherId)
            }).ToList()
        };
    }

    private async Task<ILookup<string, string>> GetRoles(List<string> userIds, CancellationToken cancellationToken)
    {
        var pairs = await (
                from userRole in _context.UserRoles
                join role in _context.Roles on userRole.RoleId equals role.Id
                where userIds.Contains(userRole.UserId)
                select new { userRole.UserId, role.Name })
            .ToListAsync(cancellationToken);

        return pairs.Where(p => p.Name != null).ToLookup(p => p.UserId, p => p.Name!);
    }

    // UserName je u nás e-mail, takže ho ostatním uživatelům celý neukazujeme.
    private static string GetPublicDisplayName(string? fullName, string? userName)
    {
        if (!string.IsNullOrWhiteSpace(fullName))
        {
            return fullName;
        }

        if (string.IsNullOrWhiteSpace(userName))
        {
            return UserRoles.ApiStudent;
        }

        var at = userName.IndexOf('@');
        return at > 0 ? userName[..at] : userName;
    }
}
