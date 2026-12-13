namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Žebříček jedné kategorie. WinnerTeacherIds jsou trvale zapsaní vítězové –
/// u otevřeného pololetí a u kategorie bez hlasů je pole prázdné, při shodě je vítězů víc.
/// </summary>
public record CategoryResultDto(
    int TeacherTitleId,
    string Title,
    List<RankingEntryDto> Ranking,
    List<int> WinnerTeacherIds
);
