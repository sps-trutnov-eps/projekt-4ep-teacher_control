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

    /// <summary>Nejdelší pozdní příchod učitele, pokud žádný nemá, je Time 0, Date null a Link prázdný.</summary>
    public required LongestLateArrivalResponse LongestLateArrival { get; set; }

    public required MoodResponse Mood { get; set; }

    /// <summary>1-5, kolikrát byl učitel letos bingován oproti učiteli s nejvíce bingy, krát 5 (1 pokud nikdo nebingoval).</summary>
    [Range(1, 5)]
    public required int Binginess { get; set; }

    /// <summary>Nejbingovanější hláška učitele dnes.</summary>
    public required BingoOfDayResponse BingoOfDay { get; set; }

    /// <summary>Přesně 5 položek, nejnovější ocenění první, chybějící jsou doplněné prázdnými položkami.</summary>
    public required List<TeacherAwardResponse> Awards { get; set; }
}
