using System.ComponentModel.DataAnnotations;

namespace TeacherControl.Api.Features.Rating.DTOs;

/// <summary>
/// Doplňující údaje o učiteli. Jméno, fotka a průměr recenzí jsou v seznamu (<see cref="TeacherListItemResponse"/>).
/// </summary>
public class TeacherProfileResponse
{
    public required string Bio { get; set; }

    /// <summary>0-5, kde 5 = učitel s nejmenší absencí, 0 = učitel s největší absencí (zaokrouhleno).</summary>
    public required int Abstention { get; set; }

    /// <summary>Nejdelší pozdní příchod učitele, nebo null, pokud žádný nemá.</summary>
    public LongestLateArrivalResponse? LongestLateArrival { get; set; }

    /// <summary>0-5, relativně k učiteli s nejvíce odškrtnutými hláškami (zaokrouhleno).</summary>
    public required int Binginess { get; set; }

    /// <summary>Hláška tohoto učitele z dnešního bingo přihlášeného uživatele.</summary>
    public required BingoOfDayResponse BingoOfDay { get; set; }

    /// <summary>Nálada učitele zaokrouhlená na celé číslo 1-5.</summary>
    [Range(1, 5)]
    public required int Mood { get; set; }

    /// <summary>Nejvýše 5 nejnovějších ocenění.</summary>
    public required List<TeacherAwardResponse> Awards { get; set; }

    /// <summary>Jestli přihlášený uživatel učitele už hodnotil.</summary>
    public required UserReviewResponse UserReviewed { get; set; }
}

public class LongestLateArrivalResponse
{
    /// <summary>Délka pozdního příchodu v celých minutách.</summary>
    public required int Time { get; set; }

    public required DateOnly Date { get; set; }
}

public class BingoOfDayResponse
{
    public required bool Exists { get; set; }

    /// <summary>Text hlášky, prázdný řetězec pokud hláška neexistuje.</summary>
    public required string Content { get; set; }

    /// <summary>Odkaz na bingo, prázdný řetězec pokud hláška neexistuje.</summary>
    public required string Link { get; set; }
}

public class UserReviewResponse
{
    public required bool Did { get; set; }

    /// <summary>Hodnocení uživatele 1-5, 0 pokud učitele nehodnotil.</summary>
    public required int Rating { get; set; }

    /// <summary>Odkaz na hodnocení, prázdný řetězec pokud učitele nehodnotil.</summary>
    public required string Link { get; set; }
}

public class TeacherAwardResponse
{
    public required string Award { get; set; }

    /// <summary>Nezáporné číslo pololetí (TitleVoteEntity.Pololeti), 0 odpovídá roku 2026.</summary>
    [Range(0, int.MaxValue)]
    public required int Year { get; set; }
}
