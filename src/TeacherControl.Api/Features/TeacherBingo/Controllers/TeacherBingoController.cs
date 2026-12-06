using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using TeacherControl.Api.Features.Abstence.Controllers;
using TeacherControl.Api.Features.TeacherBingo.Services;

namespace TeacherControl.Api.Features.TeacherBingo.Controllers;

[Authorize]
[ApiController]
public class TeacherBingoController : ControllerBase
{
    private readonly ILogger<AbstenceController> _logger;
    private readonly TeacherBingoService _teacherBingoService;

    public TeacherBingoController(ILogger<AbstenceController> logger, TeacherBingoService teacherBingoService)
    {
        _logger = logger;
        _teacherBingoService = teacherBingoService;
    }
}
