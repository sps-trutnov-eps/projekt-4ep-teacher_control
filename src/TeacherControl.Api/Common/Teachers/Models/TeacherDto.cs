namespace TeacherControl.Api.Common.Teachers.Models;

public class TeacherDto
{
    public required int Id { get; set; }
    public required string Name { get; set; }
    public string? PhotoUrl { get; set; }
    public string? LoginName { get; set; }
    public required string Description { get; set; }
    public required float Mood { get; set; }

    /// <summary>Průměr hvězdičkových hodnocení (1–5) z tabulky Reviews, <c>null</c> bez hodnocení.</summary>
    public double? AverageRating { get; set; }

    public required int RatingCount { get; set; }

    /// <summary>Skrytý učitel; <c>true</c> vidí jen správce (běžné výpisy skryté učitele vůbec nevrací).</summary>
    public required bool IsHidden { get; set; }
}
