namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Přehled všech kategorií aktuálního pololetí a toho, komu v nich přihlášený žák hlasoval.
/// </summary>
public record PololetiOverviewDto(int Pololeti, string PololetiText, List<CategoryOverviewDto> Categories);

/// <summary>
/// MyVote je null, pokud žák v kategorii ještě nehlasoval.
/// </summary>
public record CategoryOverviewDto(int TeacherTitleId, string Title, MyVoteDto? MyVote);

public record MyVoteDto(int TeacherId, string TeacherName);
