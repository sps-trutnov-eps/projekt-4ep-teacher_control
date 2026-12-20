namespace TeacherControl.Api.Features.Rating.Models;

public class UserReviewResponse
{
    public required bool Did { get; set; }

    /// <summary>Hodnocení studenta 1-5, 0 pokud učitele nehodnotil.</summary>
    public required int Rating { get; set; }

    /// <summary>Odkaz na hodnocení, prázdný řetězec pokud učitele nehodnotil.</summary>
    public required string Link { get; set; }
}
