namespace TeacherControl.Api.Common.SchoolTerms.Models;

/// <summary>
///     Pololetí. <c>Pololeti</c> je stejné číslo, jaké se ukládá v DB (TitleVoteEntity, HistoricTitleEntity):
///     0 = 1. pololetí 2026/2027, 1 = 2. pololetí 2026/2027, 2 = 1. pololetí 2027/2028, …
/// </summary>
public class SchoolTermDto
{
    public required int Pololeti { get; set; }

    /// <summary>Např. „2026/2027 – 1. pololetí“.</summary>
    public required string Text { get; set; }

    public required DateOnly StartsOn { get; set; }
    public required DateOnly EndsOn { get; set; }
}
