using System.ComponentModel.DataAnnotations;

namespace TeacherControl.Api.Features.Rating.Models;

public class MoodResponse
{
    /// <summary>Nálada učitele zaokrouhlená na celé číslo 1-5.</summary>
    [Range(1, 5)]
    public required int Content { get; set; }

    public required string Link { get; set; }
}
