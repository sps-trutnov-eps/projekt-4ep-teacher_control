using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Common.Teachers.Models;
using TeacherControl.Api.Data;

namespace TeacherControl.Api.Common.Teachers.Services;

public class TeacherService
{
    private readonly AppDbContext _context;
    
    public TeacherService(AppDbContext appDbContext)
    {
        _context = appDbContext;
    }

    public async Task<TeacherListDto> GetTeachers(int pageNumber, int pageSize, CancellationToken cancellationToken)
    {
        var teachers = await _context.Teachers
            .OrderBy(t => t.Id)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TeacherDto
            {
                Id = t.Id,
                Name = t.Name,
                PhotoUrl = t.PhotoUrl,
                LoginName = t.LoginName,
                Description = t.Description,
                Mood = t.Mood
            })
            .ToListAsync(cancellationToken);

        return new TeacherListDto
        {
            PageNumber = pageNumber,
            PageSize = pageSize,
            Teachers = teachers
        };
    }
}
