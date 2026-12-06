using Microsoft.AspNetCore.Mvc;

using TeacherControl.Api.Common.Services;

namespace TeacherControl.Api.Common.Controllers;

[ApiController]
public class TeacherController : ControllerBase
{
    private readonly TeacherService _teacherService;

    public TeacherController(TeacherService teacherService)
    {
        _teacherService = teacherService;
    }
    
    public async Task<IActionResult> GetTeachers(
        int pageNumber, int pageSize, CancellationToken cancellationToken)
    {
        var teachers = await _teacherService
            .GetTeachers(pageNumber, pageSize, cancellationToken);
        
        return Ok(teachers);
    }
}
