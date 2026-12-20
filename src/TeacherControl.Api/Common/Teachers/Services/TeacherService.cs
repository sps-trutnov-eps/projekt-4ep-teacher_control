using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Common.Teachers.Models;
using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;

namespace TeacherControl.Api.Common.Teachers.Services;

/// <summary>
///     Společná data o učitelích. Featury, které potřebují jen základní údaje o učiteli
///     (jméno, fotka, popis, nálada), by měly používat tuto službu / endpointy <c>/api/teachers</c>
///     místo vlastních kopií stejného dotazu.
///     Seznam učitelů je v DB: <c>DatabaseSeeder</c> naplní jen výchozí učitele do prázdné DB,
///     dál ho spravuje správce přes <see cref="CreateTeacher"/>, <see cref="UpdateTeacher"/> a <see cref="SetHidden"/>.
/// </summary>
public class TeacherService
{
    /// <summary>Výchozí nálada nového učitele (střed škály 1–5, stejně jako u seedovaných).</summary>
    public const float DefaultMood = 3;

    private readonly AppDbContext _context;

    public TeacherService(AppDbContext appDbContext)
    {
        _context = appDbContext;
    }

    public async Task<TeacherListDto> GetTeachers(int pageNumber, int pageSize, CancellationToken cancellationToken)
    {
        return await GetTeachers(pageNumber, pageSize, null, false, cancellationToken);
    }

    public async Task<TeacherListDto> GetTeachers(
        int pageNumber, int pageSize, string? search, CancellationToken cancellationToken)
    {
        return await GetTeachers(pageNumber, pageSize, search, false, cancellationToken);
    }

    /// <param name="includeHidden">Vrátit i skryté učitele (jen pro správce).</param>
    public async Task<TeacherListDto> GetTeachers(
        int pageNumber, int pageSize, string? search, bool includeHidden, CancellationToken cancellationToken)
    {
        var query = _context.Teachers.AsNoTracking();
        if (!includeHidden)
        {
            query = query.Visible();
        }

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
        return await GetTeacher(teacherId, false, cancellationToken);
    }

    /// <param name="includeHidden">Vrátit i skrytého učitele (jen pro správce).</param>
    public async Task<TeacherDto?> GetTeacher(int teacherId, bool includeHidden, CancellationToken cancellationToken)
    {
        var query = _context.Teachers.AsNoTracking();
        if (!includeHidden)
        {
            query = query.Visible();
        }

        return await ProjectToDto(query.Where(t => t.Id == teacherId)).FirstOrDefaultAsync(cancellationToken);
    }

    /// <summary>Existuje a není skrytý.</summary>
    public async Task<bool> TeacherExists(int teacherId, CancellationToken cancellationToken)
    {
        return await _context.Teachers.Visible().AnyAsync(t => t.Id == teacherId, cancellationToken);
    }

    public async Task<TeacherWriteResult> CreateTeacher(SaveTeacherRequest request, CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await NameTaken(name, null, cancellationToken))
        {
            return new TeacherWriteResult(TeacherWriteOutcome.DuplicateName);
        }

        var teacher = new TeacherEntity { Name = name, Mood = DefaultMood };
        Apply(teacher, request);
        _context.Teachers.Add(teacher);
        await _context.SaveChangesAsync(cancellationToken);

        return new TeacherWriteResult(TeacherWriteOutcome.Success,
            await GetTeacher(teacher.Id, true, cancellationToken));
    }

    /// <summary>Upraví jméno, fotku, login a popis. Náladu a hodnocení nemění (ty tvoří studenti).</summary>
    public async Task<TeacherWriteResult> UpdateTeacher(
        int teacherId, SaveTeacherRequest request, CancellationToken cancellationToken)
    {
        var teacher = await _context.Teachers.FirstOrDefaultAsync(t => t.Id == teacherId, cancellationToken);
        if (teacher is null)
        {
            return new TeacherWriteResult(TeacherWriteOutcome.NotFound);
        }

        if (await NameTaken(request.Name.Trim(), teacherId, cancellationToken))
        {
            return new TeacherWriteResult(TeacherWriteOutcome.DuplicateName);
        }

        Apply(teacher, request);
        await _context.SaveChangesAsync(cancellationToken);

        return new TeacherWriteResult(TeacherWriteOutcome.Success,
            await GetTeacher(teacher.Id, true, cancellationToken));
    }

    /// <summary>Soft hide: učitel zmizí z běžných výpisů, žádná data se nemažou. <c>false</c> ho vrátí zpět.</summary>
    public async Task<TeacherWriteResult> SetHidden(int teacherId, bool isHidden, CancellationToken cancellationToken)
    {
        var teacher = await _context.Teachers.FirstOrDefaultAsync(t => t.Id == teacherId, cancellationToken);
        if (teacher is null)
        {
            return new TeacherWriteResult(TeacherWriteOutcome.NotFound);
        }

        teacher.IsHidden = isHidden;
        await _context.SaveChangesAsync(cancellationToken);

        return new TeacherWriteResult(TeacherWriteOutcome.Success,
            await GetTeacher(teacher.Id, true, cancellationToken));
    }

    private static void Apply(TeacherEntity teacher, SaveTeacherRequest request)
    {
        teacher.Name = request.Name.Trim();
        teacher.PhotoUrl = NullIfBlank(request.PhotoUrl);
        teacher.LoginName = NullIfBlank(request.LoginName);
        teacher.Description = request.Description?.Trim() ?? "";
    }

    private static string? NullIfBlank(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }

    private async Task<bool> NameTaken(string name, int? exceptTeacherId, CancellationToken cancellationToken)
    {
        var lowered = name.ToLower();
        return await _context.Teachers.AnyAsync(
            t => t.Name.ToLower() == lowered && (exceptTeacherId == null || t.Id != exceptTeacherId),
            cancellationToken);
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
            RatingCount = t.Reviews.Count,
            IsHidden = t.IsHidden
        });
    }
}
