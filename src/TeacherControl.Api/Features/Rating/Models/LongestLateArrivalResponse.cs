namespace TeacherControl.Api.Features.Rating.Models;

public class LongestLateArrivalResponse
{
    /// <summary>Délka pozdního příchodu v celých minutách, 0 pokud učitel žádný nemá.</summary>
    public required int Time { get; set; }

    /// <summary>Datum pozdního příchodu, null pokud učitel žádný nemá.</summary>
    public required DateOnly? Date { get; set; }

    /// <summary>Odkaz na pozdní příchod, prázdný řetězec pokud učitel žádný nemá.</summary>
    public required string Link { get; set; }
}
