namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Výsledek uzavření pololetí v PololetiService – controller si podle něj vybere HTTP odpověď.
/// </summary>
public enum CloseOutcome
{
    Success,

    // Pololetí už je uzavřené (i když ho souběžně uzavřel jiný požadavek).
    AlreadyClosed,

    // Pololetí ještě nezačalo – uzavřít jde jen aktuální.
    NotFound
}

/// <summary>
/// Response je vyplněná jen u výsledku Success.
/// </summary>
public record CloseResult(CloseOutcome Outcome, CloseSemesterResponse? Response = null);
