using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Pololeti.Models;
using TeacherControl.Api.Features.Pololeti.Services;

namespace TeacherControl.Api.Features.Pololeti.Controllers;

// Celá featura je jen pro přihlášené: odhlášený dostane na všech /api/pololeti/* 401
// a o učitelích se nic nedozví.
[Authorize]
[ApiController]
[Authorize]
[Route("api/pololeti")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
public class PololetiController : ControllerBase
{
    // Frontend kontroluje roli „admin“ (shared/auth), Rating používá „Admin“ – platí obě.
    private const string AdminRoles = "admin,Admin";

    private readonly ILogger<PololetiController> _logger;
    private readonly PololetiService _pololetiService;
    private readonly UserManager<UserEntity> _userManager;

    public PololetiController(ILogger<PololetiController> logger, PololetiService pololetiService,
        UserManager<UserEntity> userManager)
    {
        _logger = logger;
        _pololetiService = pololetiService;
        _userManager = userManager;
    }

    [HttpGet("teachers")]
    [ProducesResponseType<List<PololetiTeacherDto>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<List<PololetiTeacherDto>>> GetTeachers()
        => Ok(await _pololetiService.GetTeachersAsync());

    // Přihlášenému uživateli se navíc vyplní, komu dal o který titul hlas.
    [HttpGet("teachers/{teacherId:int}")]
    [ProducesResponseType<TeacherCardDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<TeacherCardDto>> GetTeacher(int teacherId)
    {
        var teacher = await _pololetiService.GetTeacherCardAsync(teacherId, _userManager.GetUserId(User));
        if (teacher is null)
        {
            _logger.LogError("Učitel {TeacherId} nebyl nalezen", teacherId);
            return NotFound();
        }

        return Ok(teacher);
    }

    [HttpPost("teachers/{teacherId:int}/votes")]
    [ProducesResponseType<TeacherCardDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TeacherCardDto>> Vote(int teacherId, [FromBody] CastVoteRequest request)
    {
        var userId = _userManager.GetUserId(User);
        if (userId is null)
        {
            _logger.LogError("Hlas pro učitele {TeacherId} odmítnut — chybí identita přihlášeného uživatele",
                teacherId);
            return Unauthorized();
        }

        var result = await _pololetiService.VoteAsync(teacherId, userId, request.TeacherTitleId);
        switch (result.Outcome)
        {
            case VoteOutcome.Success:
                return Ok(result.Teacher);
            case VoteOutcome.TeacherNotFound:
                _logger.LogError("Učitel {TeacherId} nebyl nalezen", teacherId);
                return NotFound();
            case VoteOutcome.TitleNotFound:
                _logger.LogError("Titul {TeacherTitleId} nebyl nalezen", request.TeacherTitleId);
                return NotFound();
            case VoteOutcome.Conflict:
                _logger.LogWarning("Souběžný hlas uživatele {UserId} o titul {TeacherTitleId}", userId, request.TeacherTitleId);
                _logger.LogError("Souběžný hlas uživatele {UserId} o titul {TeacherTitleId}", userId,
                    request.TeacherTitleId);
                return Conflict();
            case VoteOutcome.InternalError:
                _logger.LogError(
                    "Přihlášený uživatel {UserId} nebyl v DB nalezen při hlasování pro učitele {TeacherId}", userId,
                    teacherId);
                return StatusCode(StatusCodes.Status500InternalServerError);
            default:
                _logger.LogError("Neočekávaný výsledek hlasování {Outcome} pro učitele {TeacherId}", result.Outcome,
                    teacherId);
                return StatusCode(StatusCodes.Status500InternalServerError);
        }
    }

    /// <summary>Kategorie aktuálního pololetí a u každé, komu v ní přihlášený žák hlasoval.</summary>
    [HttpGet("categories")]
    [ProducesResponseType<PololetiOverviewDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<PololetiOverviewDto>> GetCategories()
    {
        var userId = _userManager.GetUserId(User);
        if (userId is null)
            return Unauthorized();

        return Ok(await _pololetiService.GetOverviewAsync(userId));
    }

    /// <summary>Aktuální pololetí a všechna uzavřená, od nejnovějšího.</summary>
    [HttpGet("semesters")]
    [ProducesResponseType<List<SemesterDto>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<List<SemesterDto>>> GetSemesters()
        => Ok(await _pololetiService.GetSemestersAsync());

    /// <summary>Žebříček všech kategorií pololetí; u uzavřeného i trvale zapsaní vítězové.</summary>
    [HttpGet("results")]
    [ProducesResponseType<SemesterResultsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SemesterResultsDto>> GetResults([FromQuery, BindRequired] int pololeti)
    {
        var results = await _pololetiService.GetResultsAsync(pololeti);
        return results is null ? NotFound() : Ok(results);
    }

    /// <summary>Uzavře aktuální pololetí a natrvalo zapíše vítěze kategorií. Jen pro správce.</summary>
    [HttpPost("close")]
    [ProducesResponseType<CloseSemesterResponse>(StatusCodes.Status200OK)]
    [Authorize(Roles = AdminRoles)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CloseSemesterResponse>> Close([FromBody] CloseSemesterRequest request)
    {
        var userId = _userManager.GetUserId(User);
        var result = await _pololetiService.CloseAsync(request.Pololeti, userId);
        switch (result.Outcome)
        {
            case CloseOutcome.Success:
                _logger.LogInformation("Pololetí {Pololeti} uzavřel uživatel {UserId}", request.Pololeti, userId);
                return Ok(result.Response);
            case CloseOutcome.AlreadyClosed:
                return Conflict(new ProblemDetails
                {
                    Status = StatusCodes.Status409Conflict,
                    Title = "Toto pololetí již bylo uzavřeno."
                });
            case CloseOutcome.NotFound:
                return NotFound(new ProblemDetails
                {
                    Status = StatusCodes.Status404NotFound,
                    Title = "Toto pololetí ještě nezačalo, uzavřít jde jen aktuální pololetí."
                });
            default:
                _logger.LogError("Neočekávaný výsledek uzavření {Outcome} pololetí {Pololeti}", result.Outcome, request.Pololeti);
                return StatusCode(StatusCodes.Status500InternalServerError);
        }
    }

    /// <summary>Ocenění učitele z uzavřených pololetí (sekce Ocenění v profilu učitele).</summary>
    [HttpGet("teachers/{teacherId:int}/awards")]
    [ProducesResponseType<List<TeacherAwardDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<List<TeacherAwardDto>>> GetTeacherAwards(int teacherId)
    {
        var awards = await _pololetiService.GetTeacherAwardsAsync(teacherId);
        return awards is null ? NotFound() : Ok(awards);
    }
}
