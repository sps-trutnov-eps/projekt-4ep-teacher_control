namespace TeacherControl.Api.Features.Rating.Models;

public class BingoOfDayResponse
{
    public required bool Exists { get; set; }

    /// <summary>Text hlášky, prázdný řetězec pokud dnes žádná odškrtnutá není.</summary>
    public required string Content { get; set; }

    /// <summary>Odkaz na hlášku, prázdný řetězec pokud dnes žádná odškrtnutá není.</summary>
    public required string Link { get; set; }
}
