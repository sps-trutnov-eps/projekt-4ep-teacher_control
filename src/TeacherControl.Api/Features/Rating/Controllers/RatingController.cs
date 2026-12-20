using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using TeacherControl.Api.Features.Rating.Models;
using TeacherControl.Api.Features.Rating.Services;

namespace TeacherControl.Api.Features.Rating.Controllers;

[ApiController]
[Route("api/rating")]
[Authorize]
public class RatingController : ControllerBase
{
    private readonly ILogger<RatingController> _logger;
    private readonly RatingService _ratingService;

    public RatingController(ILogger<RatingController> logger, RatingService ratingService)
    {
        _logger = logger;
        _ratingService = ratingService;
    }

    [HttpPost]
    [ProducesResponseType(typeof(ReviewResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateReview([FromBody] CreateReviewRequest request)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (studentId is null)
            return Unauthorized();

        var result = await _ratingService.CreateReviewAsync(studentId, request);

        switch (result.Status)
        {
            case CreateReviewStatus.TeacherNotFound:
                _logger.LogInformation("Teacher {TeacherId} for a new review was not found.", request.TeacherId);
                return Problem(statusCode: StatusCodes.Status404NotFound, title: "Teacher not found.");

            case CreateReviewStatus.AlreadyReviewed:
                _logger.LogInformation("Student already reviewed teacher {TeacherId}.", request.TeacherId);
                return Problem(statusCode: StatusCodes.Status409Conflict, title: "Teacher was already reviewed.");

            default:
                return CreatedAtAction(nameof(GetReview), new { reviewId = result.Review!.Id }, result.Review);
        }
    }

    [HttpGet("{reviewId:int}")]
    [ProducesResponseType(typeof(ReviewResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReview(int reviewId)
    {
        var review = await _ratingService.GetReviewAsync(reviewId);
        if (review is null)
        {
            _logger.LogInformation("Review {ReviewId} was not found.", reviewId);
            return Problem(statusCode: StatusCodes.Status404NotFound, title: "Review not found.");
        }

        return Ok(review);
    }

    /// <summary>Seznam všech učitelů (id, jméno, fotka, průměr recenzí).</summary>
    [HttpGet("teachers")]
    [ProducesResponseType(typeof(List<TeacherListItemResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetTeachers()
    {
        var teachers = await _ratingService.GetTeachersAsync();
        return Ok(teachers);
    }

    /// <summary>Doplňující údaje o učiteli pro přihlášeného studenta.</summary>
    [HttpGet("teacher/{teacherId:int}")]
    [ProducesResponseType(typeof(TeacherProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTeacherProfile(int teacherId)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
            return Unauthorized();

        var profile = await _ratingService.GetTeacherProfileAsync(teacherId, userId);
        if (profile is null)
        {
            _logger.LogInformation("Teacher {TeacherId} was not found.", teacherId);
            return Problem(statusCode: StatusCodes.Status404NotFound, title: "Teacher not found.");
        }

        return Ok(profile);
    }
}
