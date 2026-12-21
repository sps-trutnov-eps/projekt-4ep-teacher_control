using System.ComponentModel.DataAnnotations;

namespace TeacherControl.Api.Features.Rating.Models;

public class TeacherAwardResponse
{
    /// <summary>Název ocenění, prázdný řetězec u doplněné prázdné položky.</summary>
    public required string Award { get; set; }

    /// <summary>Nezáporné číslo pololetí (TitleVoteEntity.Pololeti), 0 odpovídá roku 2026.</summary>
    [Range(0, int.MaxValue)]
    public required int Year { get; set; }

    /// <summary>Odkaz na pololetí, prázdný řetězec u doplněné prázdné položky.</summary>
    public required string Link { get; set; }
}
