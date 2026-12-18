namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Výsledky jednoho pololetí po kategoriích. U otevřeného pololetí jde o průběžné pořadí.
/// </summary>
public record SemesterResultsDto(
    int Pololeti,
    string PololetiText,
    bool IsClosed,
    List<CategoryResultDto> Categories
);
