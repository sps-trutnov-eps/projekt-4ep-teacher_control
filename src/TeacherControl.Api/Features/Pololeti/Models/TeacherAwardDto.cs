namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Ocenění učitele = vítězství v kategorii uzavřeného pololetí (pro sekci Ocenění v profilu učitele).
/// </summary>
public record TeacherAwardDto(int TeacherTitleId, string Title, int Pololeti, string PololetiText);
