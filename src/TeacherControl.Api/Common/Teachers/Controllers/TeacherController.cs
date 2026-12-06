using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Common.Teachers.Services;
using TeacherControl.Api.Data;

namespace TeacherControl.Api.Common.Teachers.Controllers;

[ApiController]
[Route("api/teachers")]
public class TeacherController : ControllerBase
{
    private readonly TeacherService _teacherService;
    private readonly AppDbContext _db;

    public TeacherController(TeacherService teacherService, AppDbContext db)
    {
        _teacherService = teacherService;
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetTeachers(
        [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 100, CancellationToken cancellationToken = default)
    {
        if (pageNumber < 1 || pageSize is < 1 or > 100)
            return BadRequest("pageNumber must be positive and pageSize must be between 1 and 100.");

        return Ok(await _teacherService.GetTeachers(pageNumber, pageSize, cancellationToken));
    }

    [HttpGet("{teacherId:int}")]
    public async Task<IActionResult> GetTeacher(int teacherId, CancellationToken cancellationToken)
    {
        var teacher = await _db.Teachers.AsNoTracking()
            .Where(item => item.Id == teacherId)
            .Select(item => new
            {
                item.Id,
                item.Name,
                item.PhotoUrl,
                item.LoginName,
                item.Description,
                item.Mood
            })
            .FirstOrDefaultAsync(cancellationToken);

        return teacher is null ? NotFound() : Ok(teacher);
    }
}
