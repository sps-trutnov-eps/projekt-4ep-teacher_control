using System.ComponentModel.DataAnnotations;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using TeacherControl.Api.Common.Teachers.Models;
using TeacherControl.Api.Common.Teachers.Services;

namespace TeacherControl.Api.Common.Teachers.Controllers;

// Bez přihlášení není nic o učitelích vidět (viz docs/features/login.md, D4).
[ApiController]
[Authorize]
[Route("api/teachers")]
public class TeacherController : ControllerBase
{
    private readonly TeacherService _teacherService;

    public TeacherController(TeacherService teacherService)
    {
        _teacherService = teacherService;
    }

    /// <summary>Stránkovaný seznam učitelů, volitelně filtrovaný podle jména (bez ohledu na velikost písmen).</summary>
    [HttpGet]
    [ProducesResponseType<TeacherListDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<TeacherListDto>> GetTeachers(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 100,
        [FromQuery] [StringLength(100)] string? search = null,
        CancellationToken cancellationToken = default)
    {
        if (pageNumber < 1 || pageSize is < 1 or > 100)
            return BadRequest("pageNumber must be positive and pageSize must be between 1 and 100.");

        return Ok(await _teacherService.GetTeachers(pageNumber, pageSize, search, cancellationToken));
    }

    /// <summary>Základní údaje o jednom učiteli.</summary>
    [HttpGet("{teacherId:int}")]
    [ProducesResponseType<TeacherDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TeacherDto>> GetTeacher(int teacherId, CancellationToken cancellationToken)
    {
        var teacher = await _teacherService.GetTeacher(teacherId, cancellationToken);
        return teacher is null ? NotFound() : Ok(teacher);
    }
}
