using System.ComponentModel.DataAnnotations;

namespace TeacherControl.Api.Features.Rating.Models;

/// <summary>
/// Doplňující údaje o učiteli. Jméno, fotka a průměr recenzí jsou v seznamu (<see cref="TeacherListItemResponse"/>).
/// </summary>
public class TeacherProfileResponse
{
    /// <summary>Životopis učitele, prázdný řetězec pokud chybí.</summary>
    public required string Bio { get; set; }

    /// <summary>Hodnocení učitele přihlášeným studentem.</summary>
    public required UserReviewResponse UserReviewed { get; set; }

    /// <summary>1-5, zameškaná doba učitele letos oproti učiteli, který zameškal nejvíc (5 = nejméně).</summary>
    [Range(1, 5)]
    public required int Abstention { get; set; }

    /// <summary>Nejdelší pozdní příchod učitele, nebo null, pokud žádný nemá.</summary>
    public LongestLateArrivalResponse? LongestLateArrival { get; set; }

    public required MoodResponse Mood { get; set; }

    /// <summary>0-5, kolikrát byl učitel letos bingován oproti učiteli s nejvíce bingy, krát 5.</summary>
    [Range(0, 5)]
    public required int Binginess { get; set; }

    /// <summary>Nejbingovanější hláška učitele dnes.</summary>
    public required BingoOfDayResponse BingoOfDay { get; set; }

    /// <summary>Přesně 5 položek, nejnovější ocenění první, chybějící jsou doplněné prázdnými položkami.</summary>
    public required List<TeacherAwardResponse> Awards { get; set; }
}

public class UserReviewResponse
{
    public required bool Did { get; set; }

    /// <summary>Hodnocení studenta 1-5, 0 pokud učitele nehodnotil.</summary>
    public required int Rating { get; set; }

    /// <summary>Odkaz na hodnocení, prázdný řetězec pokud učitele nehodnotil.</summary>
    public required string Link { get; set; }
}

public class LongestLateArrivalResponse
{
    /// <summary>Délka pozdního příchodu v celých minutách.</summary>
    public required int Time { get; set; }

    public required DateOnly Date { get; set; }

    public required string Link { get; set; }
}

public class MoodResponse
{
    /// <summary>Nálada učitele zaokrouhlená na celé číslo 1-5.</summary>
    [Range(1, 5)]
    public required int Content { get; set; }

    public required string Link { get; set; }
}

public class BingoOfDayResponse
{
    public required bool Exists { get; set; }

    /// <summary>Text hlášky, prázdný řetězec pokud dnes žádná odškrtnutá není.</summary>
    public required string Content { get; set; }

    /// <summary>Odkaz na hlášku, prázdný řetězec pokud dnes žádná odškrtnutá není.</summary>
    public required string Link { get; set; }
}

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
