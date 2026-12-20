using System.ComponentModel.DataAnnotations;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using TeacherControl.Api.Common.Teachers.Models;
using TeacherControl.Api.Common.Teachers.Services;
using TeacherControl.Api.Common.Users;

namespace TeacherControl.Api.Common.Teachers.Controllers;

// Bez přihlášení není nic o učitelích vidět (viz docs/features/login.md, D4).
// Přidávat, upravovat a skrývat učitele smí jen správce (role Admin).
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

    /// <summary>
    ///     Stránkovaný seznam učitelů, volitelně filtrovaný podle jména (bez ohledu na velikost písmen).
    ///     Skryté učitele vrací jen správci s <c>includeHidden=true</c>.
    /// </summary>
    [HttpGet]
    [ProducesResponseType<TeacherListDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<TeacherListDto>> GetTeachers(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 100,
        [FromQuery] [StringLength(100)] string? search = null,
        [FromQuery] bool includeHidden = false,
        CancellationToken cancellationToken = default)
    {
        if (pageNumber < 1 || pageSize is < 1 or > 100)
            return BadRequest("pageNumber must be positive and pageSize must be between 1 and 100.");
        if (includeHidden && !User.IsInRole(UserRoles.Admin))
        {
            return Forbid();
        }

        return Ok(await _teacherService.GetTeachers(pageNumber, pageSize, search, includeHidden, cancellationToken));
    }

    /// <summary>Základní údaje o jednom učiteli. Skrytý učitel je 404, kromě správce.</summary>
    [HttpGet("{teacherId:int}")]
    [ProducesResponseType<TeacherDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TeacherDto>> GetTeacher(int teacherId, CancellationToken cancellationToken)
    {
        var teacher = await _teacherService.GetTeacher(teacherId, User.IsInRole(UserRoles.Admin), cancellationToken);
        return teacher is null ? NotFound() : Ok(teacher);
    }

    /// <summary>Přidá učitele (nálada začíná na 3). Jen pro správce.</summary>
    [HttpPost]
    [Authorize(Roles = UserRoles.Admin)]
    [ProducesResponseType<TeacherDto>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TeacherDto>> CreateTeacher(
        [FromBody] SaveTeacherRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest("Name is required.");
        }

        var result = await _teacherService.CreateTeacher(request, cancellationToken);
        return result.Outcome switch
        {
            TeacherWriteOutcome.Success =>
                CreatedAtAction(nameof(GetTeacher), new { teacherId = result.Teacher!.Id }, result.Teacher),
            TeacherWriteOutcome.DuplicateName => Conflict("A teacher with this name already exists."),
            _ => StatusCode(StatusCodes.Status500InternalServerError)
        };
    }

    /// <summary>Upraví jméno, fotku, login a popis učitele (i skrytého). Jen pro správce.</summary>
    [HttpPut("{teacherId:int}")]
    [Authorize(Roles = UserRoles.Admin)]
    [ProducesResponseType<TeacherDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TeacherDto>> UpdateTeacher(
        int teacherId, [FromBody] SaveTeacherRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest("Name is required.");
        }

        var result = await _teacherService.UpdateTeacher(teacherId, request, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>
    ///     Skryje (<c>isHidden: true</c>) nebo znovu zobrazí (<c>false</c>) učitele. Skrytý učitel zmizí
    ///     z výpisů všech featur, jeho data zůstanou. Jen pro správce.
    /// </summary>
    [HttpPut("{teacherId:int}/visibility")]
    [Authorize(Roles = UserRoles.Admin)]
    [ProducesResponseType<TeacherDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TeacherDto>> SetVisibility(
        int teacherId, [FromBody] SetTeacherVisibilityRequest request, CancellationToken cancellationToken)
    {
        var result = await _teacherService.SetHidden(teacherId, request.IsHidden, cancellationToken);
        return ToActionResult(result);
    }

    private ActionResult<TeacherDto> ToActionResult(TeacherWriteResult result)
    {
        return result.Outcome switch
        {
            TeacherWriteOutcome.Success => Ok(result.Teacher),
            TeacherWriteOutcome.NotFound => NotFound(),
            TeacherWriteOutcome.DuplicateName => Conflict("A teacher with this name already exists."),
            _ => StatusCode(StatusCodes.Status500InternalServerError)
        };
    }
}
