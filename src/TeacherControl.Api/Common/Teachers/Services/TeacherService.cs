using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Common.Teachers.Models;
using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;

namespace TeacherControl.Api.Common.Teachers.Services;

/// <summary>
///     Společná data o učitelích. Featury, které potřebují jen základní údaje o učiteli
///     (jméno, fotka, popis, nálada), by měly používat tuto službu / endpointy <c>/api/teachers</c>
///     místo vlastních kopií stejného dotazu.
/// </summary>
public class TeacherService
{
    private readonly AppDbContext _context;

    public TeacherService(AppDbContext appDbContext)
    {
        _context = appDbContext;
    }

    public async Task<TeacherListDto> GetTeachers(int pageNumber, int pageSize, CancellationToken cancellationToken)
    {
        return await GetTeachers(pageNumber, pageSize, null, cancellationToken);
    }

    public async Task<TeacherListDto> GetTeachers(
        int pageNumber, int pageSize, string? search, CancellationToken cancellationToken)
    {
        var query = _context.Teachers.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(t => t.Name.ToLower().Contains(term)
                                     || (t.LoginName != null && t.LoginName.ToLower().Contains(term)));
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var teachers = await ProjectToDto(query
                .OrderBy(t => t.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize))
            .ToListAsync(cancellationToken);

        return new TeacherListDto
        {
            PageNumber = pageNumber,
            PageSize = pageSize,
            TotalCount = totalCount,
            Teachers = teachers
        };
    }

    public async Task<TeacherDto?> GetTeacher(int teacherId, CancellationToken cancellationToken)
    {
        return await ProjectToDto(_context.Teachers.AsNoTracking().Where(t => t.Id == teacherId))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<bool> TeacherExists(int teacherId, CancellationToken cancellationToken)
    {
        return await _context.Teachers.AnyAsync(t => t.Id == teacherId, cancellationToken);
    }

    private static IQueryable<TeacherDto> ProjectToDto(IQueryable<TeacherEntity> query)
    {
        return query.Select(t => new TeacherDto
        {
            Id = t.Id,
            Name = t.Name,
            PhotoUrl = t.PhotoUrl,
            LoginName = t.LoginName,
            Description = t.Description,
            Mood = t.Mood,
            AverageRating = t.Reviews.Average(r => (double?)r.Rating),
            RatingCount = t.Reviews.Count
        });
    }
}
