using TeacherControl.Api.Common.SchoolTerms.Models;

namespace TeacherControl.Api.Common.SchoolTerms.Services;

/// <summary>
///     Jediné místo, kde se počítá číslo pololetí a jeho text. Stejná logika je zatím ještě zkopírovaná
///     v PololetiService a HistoricTitleEntity.GetPololetiText.
///     1. pololetí = září až leden, 2. pololetí = únor až srpen. Datum se bere v čase Europe/Prague.
/// </summary>
public static class SchoolTermService
{
    /// <summary>Školní rok, ve kterém má číslo pololetí 0.</summary>
    public const int StartYear = 2026;

    public static DateOnly TodayInPrague()
    {
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeBySystemTimeZoneId(DateTime.UtcNow, "Europe/Prague"));
    }

    public static int GetPololeti(DateOnly date)
    {
        var schoolYearStart = date.Month >= 9 ? date.Year : date.Year - 1;
        var isFirstHalf = date.Month is >= 9 or 1;
        var pololeti = ((schoolYearStart - StartYear) * 2) + (isFirstHalf ? 0 : 1);
        return Math.Max(pololeti, 0);
    }

    public static int GetCurrentPololeti()
    {
        return GetPololeti(TodayInPrague());
    }

    public static string GetText(int pololeti)
    {
        var startYear = StartYear + (pololeti / 2);
        return $"{startYear}/{startYear + 1} – {(pololeti % 2) + 1}. pololetí";
    }

    public static SchoolTermDto Get(int pololeti)
    {
        var startYear = StartYear + (pololeti / 2);
        var isFirstHalf = pololeti % 2 == 0;
        return new SchoolTermDto
        {
            Pololeti = pololeti,
            Text = GetText(pololeti),
            StartsOn = isFirstHalf ? new DateOnly(startYear, 9, 1) : new DateOnly(startYear + 1, 2, 1),
            EndsOn = isFirstHalf ? new DateOnly(startYear + 1, 1, 31) : new DateOnly(startYear + 1, 8, 31)
        };
    }

    public static SchoolTermDto GetCurrent()
    {
        return Get(GetCurrentPololeti());
    }
}
