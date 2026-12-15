using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using TeacherControl.Api.Common.SchoolTerms.Models;
using TeacherControl.Api.Common.SchoolTerms.Services;

namespace TeacherControl.Api.Common.SchoolTerms.Controllers;

[ApiController]
[Authorize]
[Route("api/school-terms")]
public class SchoolTermController : ControllerBase
{
    /// <summary>Aktuální pololetí (číslo, text a rozsah dat).</summary>
    [HttpGet("current")]
    [ProducesResponseType<SchoolTermDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public ActionResult<SchoolTermDto> GetCurrent()
    {
        return Ok(SchoolTermService.GetCurrent());
    }

    /// <summary>Pololetí podle čísla z DB, např. pro převod <c>year</c> u ocenění na text.</summary>
    [HttpGet("{pololeti:int}")]
    [ProducesResponseType<SchoolTermDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public ActionResult<SchoolTermDto> Get(int pololeti)
    {
        if (pololeti is < 0 or > 1000)
        {
            return BadRequest("pololeti must be between 0 and 1000.");
        }

        return Ok(SchoolTermService.Get(pololeti));
    }
}
