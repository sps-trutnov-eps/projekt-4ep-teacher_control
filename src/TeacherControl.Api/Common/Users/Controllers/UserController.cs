using System.ComponentModel.DataAnnotations;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using TeacherControl.Api.Common.Users.Models;
using TeacherControl.Api.Common.Users.Services;

namespace TeacherControl.Api.Common.Users.Controllers;

// Přihlášený uživatel sám sebe: GET /api/auth/me (feature Login).
[ApiController]
[Authorize]
[Route("api/users")]
public class UserController : ControllerBase
{
    private readonly UserService _userService;

    public UserController(UserService userService)
    {
        _userService = userService;
    }

    /// <summary>Seznam uživatelů včetně e-mailů a rolí. Jen pro administrátory.</summary>
    [HttpGet]
    [Authorize(Roles = UserRoles.Admin)]
    [ProducesResponseType<UserListDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<UserListDto>> GetUsers(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 100,
        [FromQuery] [StringLength(100)] string? search = null,
        CancellationToken cancellationToken = default)
    {
        if (pageNumber < 1 || pageSize is < 1 or > 100)
        {
            return BadRequest("pageNumber must be positive and pageSize must be between 1 and 100.");
        }

        return Ok(await _userService.GetUsers(pageNumber, pageSize, search, cancellationToken));
    }

    /// <summary>Veřejný profil uživatele (bez e-mailu), např. pro stránku uživatele.</summary>
    [HttpGet("{userId}")]
    [ProducesResponseType<UserProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UserProfileDto>> GetUser(string userId, CancellationToken cancellationToken)
    {
        var user = await _userService.GetUserProfile(userId, cancellationToken);
        return user is null ? NotFound() : Ok(user);
    }
}
