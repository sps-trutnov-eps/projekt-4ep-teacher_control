namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Pololetí v přepínači výsledků. Otevřené je vždy jen jedno (aktuální), ostatní jsou uzavřená.
/// </summary>
public record SemesterDto(int Pololeti, string PololetiText, bool IsClosed);
