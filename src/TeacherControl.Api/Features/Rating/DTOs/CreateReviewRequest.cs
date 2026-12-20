using System.ComponentModel.DataAnnotations;

namespace TeacherControl.Api.Features.Rating.Models;

public class CreateReviewRequest
{
    public required int TeacherId { get; set; }

    [Required]
    public required string Title { get; set; }

    [Required]
    public required string Content { get; set; }

    /// <summary>Celé číslo 1 až 5, stejně jako omezení CK_Reviews_Rating v databázi.</summary>
    [Range(1, 5)]
    public required int Rating { get; set; }
}
