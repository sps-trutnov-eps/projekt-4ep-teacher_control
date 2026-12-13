using System.Globalization;

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

using Npgsql;

using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Pololeti.Models;

namespace TeacherControl.Api.Features.Pololeti.Services;

public class PololetiService
{
    // Libovolná konstanta, jen musí být unikátní mezi advisory zámky aplikace.
    private const long PololetiLockKey = 0x504F4C4F4C455449; // "POLOLETI"

    private static readonly StringComparer CzechNameComparer = StringComparer.Create(CultureInfo.GetCultureInfo("cs-CZ"), false);

    private readonly AppDbContext _context;

    public PololetiService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<PololetiTeacherDto>> GetTeachersAsync()
        => await _context.Teachers
            .OrderBy(t => t.Name)
            .Select(t => new PololetiTeacherDto(t.Id, t.Name, t.PhotoUrl))
            .ToListAsync();

    public async Task<TeacherCardDto?> GetTeacherCardAsync(int teacherId, string? userId)
    {
        var pololeti = await GetCurrentPololetiAsync();

        var teacher = await _context.Teachers
            .Where(t => t.Id == teacherId)
            .Select(t => new { t.Id, t.Name, t.PhotoUrl, t.Description })
            .FirstOrDefaultAsync();
        if (teacher is null)
            return null;

        var titles = await _context.TeacherTitles
            .OrderBy(t => t.Id)
            .Select(t => new { t.Id, t.Title })
            .ToListAsync();

        var voteCounts = await _context.TitleVotes
            .Where(v => v.TeacherId == teacherId && v.Pololeti == pololeti)
            .GroupBy(v => v.TeacherTitleId)
            .Select(g => new { TeacherTitleId = g.Key, Votes = g.Count() })
            .ToDictionaryAsync(g => g.TeacherTitleId, g => g.Votes);

        var myVotes = userId is null
            ? new Dictionary<int, int>()
            : await _context.TitleVotes
                .Where(v => v.StudentId == userId && v.Pololeti == pololeti)
                .ToDictionaryAsync(v => v.TeacherTitleId, v => v.TeacherId);

        return new TeacherCardDto(
            teacher.Id,
            teacher.Name,
            teacher.PhotoUrl,
            teacher.Description,
            pololeti,
            GetPololetiText(pololeti),
            titles.Select(t => new TitleVotesDto(
                t.Id,
                t.Title,
                voteCounts.GetValueOrDefault(t.Id),
                myVotes.TryGetValue(t.Id, out var votedTeacherId) ? votedTeacherId : null)).ToList());
    }

    // Uživatel má v pololetí jeden hlas na titul (primární klíč TitleVotes). Když o stejný titul
    // hlasuje znovu, hlas se přesune na nově vybraného učitele. Hlasuje se vždy do aktuálního
    // (otevřeného) pololetí, do uzavřeného se hlasovat nedá.
    public async Task<VoteResult> VoteAsync(int teacherId, string userId, int teacherTitleId)
    {
        await using var transaction = await BeginPololetiTransactionAsync(exclusive: false);

        try
        {
            var pololeti = await GetCurrentPololetiAsync();

            var teacher = await _context.Teachers.FindAsync(teacherId);
            if (teacher is null)
                return new VoteResult(VoteOutcome.TeacherNotFound);

            var title = await _context.TeacherTitles.FindAsync(teacherTitleId);
            if (title is null)
                return new VoteResult(VoteOutcome.TitleNotFound);

            var student = await _context.Users.FindAsync(userId);
            if (student is null)
                return new VoteResult(VoteOutcome.InternalError);

            var vote = await _context.TitleVotes.FirstOrDefaultAsync(v =>
                v.StudentId == userId && v.TeacherTitleId == teacherTitleId && v.Pololeti == pololeti);
            if (vote is null)
            {
                _context.TitleVotes.Add(new TitleVoteEntity
                {
                    StudentId = userId,
                    Student = student,
                    TeacherTitleId = teacherTitleId,
                    TeacherTitle = title,
                    TeacherId = teacherId,
                    Teacher = teacher,
                    Pololeti = pololeti
                });
            }
            else
            {
                vote.TeacherId = teacherId;
                vote.Teacher = teacher;
                vote.VotedOn = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
            if (transaction is not null)
                await transaction.CommitAsync();
        }
        catch (Exception exception) when (IsConcurrencyFailure(exception))
        {
            return new VoteResult(VoteOutcome.Conflict);
        }

        return new VoteResult(VoteOutcome.Success, await GetTeacherCardAsync(teacherId, userId));
    }

    /// <summary>
    /// Přehled kategorií aktuálního pololetí a u každé hlas přihlášeného žáka (nebo null).
    /// </summary>
    public async Task<PololetiOverviewDto> GetOverviewAsync(string userId)
    {
        var pololeti = await GetCurrentPololetiAsync();

        var titles = await _context.TeacherTitles
            .OrderBy(t => t.Id)
            .Select(t => new { t.Id, t.Title })
            .ToListAsync();

        var myVotes = await _context.TitleVotes
            .Where(v => v.StudentId == userId && v.Pololeti == pololeti)
            .Select(v => new { v.TeacherTitleId, v.TeacherId, TeacherName = v.Teacher.Name })
            .ToDictionaryAsync(v => v.TeacherTitleId, v => new MyVoteDto(v.TeacherId, v.TeacherName));

        return new PololetiOverviewDto(
            pololeti,
            GetPololetiText(pololeti),
            titles.Select(t => new CategoryOverviewDto(t.Id, t.Title, myVotes.GetValueOrDefault(t.Id))).ToList());
    }

    /// <summary>
    /// Aktuální pololetí a za ním všechna uzavřená, od nejnovějšího.
    /// </summary>
    public async Task<List<SemesterDto>> GetSemestersAsync()
    {
        var closed = await _context.ClosedPololeti
            .OrderByDescending(c => c.Pololeti)
            .Select(c => c.Pololeti)
            .ToListAsync();
        var current = closed.Count == 0 ? 0 : closed[0] + 1;

        return closed
            .Select(p => new SemesterDto(p, GetPololetiText(p), true))
            .Prepend(new SemesterDto(current, GetPololetiText(current), false))
            .ToList();
    }

    /// <summary>
    /// Žebříček všech kategorií pololetí. Null, pokud pololetí ještě nezačalo.
    /// Vítězové uzavřeného pololetí se berou z trvale zapsaných HistoricTitles, ne z hlasů.
    /// </summary>
    public async Task<SemesterResultsDto?> GetResultsAsync(int pololeti)
    {
        var current = await GetCurrentPololetiAsync();
        if (pololeti < 0 || pololeti > current)
            return null;

        var isClosed = pololeti < current;

        var titles = await _context.TeacherTitles
            .OrderBy(t => t.Id)
            .Select(t => new { t.Id, t.Title })
            .ToListAsync();

        var teachers = await _context.Teachers
            .Select(t => new { t.Id, t.Name, t.PhotoUrl })
            .ToListAsync();

        var voteCounts = await CountVotesAsync(pololeti);

        var winners = isClosed
            ? (await _context.HistoricTitles
                    .Where(h => h.Pololeti == pololeti)
                    .Select(h => new { h.TeacherTitleId, h.WinningTeacherId })
                    .ToListAsync())
                .ToLookup(h => h.TeacherTitleId, h => h.WinningTeacherId)
            : null;

        var categories = titles.Select(title =>
        {
            var sorted = teachers
                .Select(t => new
                {
                    Teacher = t,
                    Votes = voteCounts.GetValueOrDefault((title.Id, t.Id))
                })
                .OrderByDescending(e => e.Votes)
                .ThenBy(e => e.Teacher.Name, CzechNameComparer)
                .ThenBy(e => e.Teacher.Id)
                .ToList();

            // Standardní soutěžní pořadí: shoda = stejné pořadí, další se přeskočí (1, 1, 3).
            var ranking = new List<RankingEntryDto>(sorted.Count);
            for (var i = 0; i < sorted.Count; i++)
            {
                var rank = i > 0 && sorted[i].Votes == sorted[i - 1].Votes ? ranking[i - 1].Rank : i + 1;
                var t = sorted[i].Teacher;
                ranking.Add(new RankingEntryDto(t.Id, t.Name, t.PhotoUrl, sorted[i].Votes, rank));
            }

            var winnerIds = winners is null
                ? new List<int>()
                : winners[title.Id].OrderBy(id => id).ToList();

            return new CategoryResultDto(title.Id, title.Title, ranking, winnerIds);
        }).ToList();

        return new SemesterResultsDto(pololeti, GetPololetiText(pololeti), isClosed, categories);
    }

    /// <summary>
    /// Uzavře aktuální pololetí: pro každou kategorii zapíše natrvalo vítěze (při shodě všechny
    /// s nejvyšším počtem hlasů, kategorie bez hlasů vítěze nemá). Další pololetí začíná bez hlasů.
    /// </summary>
    public async Task<CloseResult> CloseAsync(int pololeti, string? closedById)
    {
        await using var transaction = await BeginPololetiTransactionAsync(exclusive: true);

        try
        {
            var current = await GetCurrentPololetiAsync();
            if (pololeti < current)
                return new CloseResult(CloseOutcome.AlreadyClosed);
            if (pololeti > current)
                return new CloseResult(CloseOutcome.NotFound);

            var voteCounts = await CountVotesAsync(pololeti);

            var winners = voteCounts
                .GroupBy(v => v.Key.TeacherTitleId)
                .SelectMany(category =>
                {
                    var max = category.Max(v => v.Value);
                    return category.Where(v => v.Value == max).Select(v => v.Key);
                })
                .ToList();

            var teacherIds = winners.Select(w => w.TeacherId).Distinct().ToList();
            var titleIds = winners.Select(w => w.TeacherTitleId).Distinct().ToList();
            var teachers = await _context.Teachers
                .Where(t => teacherIds.Contains(t.Id))
                .ToDictionaryAsync(t => t.Id);
            var titles = await _context.TeacherTitles
                .Where(t => titleIds.Contains(t.Id))
                .ToDictionaryAsync(t => t.Id);

            _context.HistoricTitles.AddRange(winners.Select(w => new HistoricTitleEntity
            {
                Pololeti = pololeti,
                TeacherTitleId = w.TeacherTitleId,
                TeacherTitle = titles[w.TeacherTitleId],
                WinningTeacherId = w.TeacherId,
                WinningTeacher = teachers[w.TeacherId]
            }));
            _context.ClosedPololeti.Add(new ClosedPololetiEntity
            {
                Pololeti = pololeti,
                ClosedById = closedById
            });

            // Pojistka k zámku: souběžné uzavření stejného pololetí by narazilo na primární klíč
            // ClosedPololeti a celé by se vrátilo, vítězové se tak nezdvojí.
            await _context.SaveChangesAsync();
            if (transaction is not null)
                await transaction.CommitAsync();
        }
        catch (Exception exception) when (IsConcurrencyFailure(exception))
        {
            return new CloseResult(CloseOutcome.AlreadyClosed);
        }

        return new CloseResult(CloseOutcome.Success, new CloseSemesterResponse(pololeti, pololeti + 1));
    }

    /// <summary>
    /// Ocenění učitele z uzavřených pololetí, od nejnovějšího. Null, pokud učitel neexistuje.
    /// Průběžné pořadí otevřeného pololetí se mezi ocenění nepočítá.
    /// </summary>
    public async Task<List<TeacherAwardDto>?> GetTeacherAwardsAsync(int teacherId)
    {
        if (!await _context.Teachers.AnyAsync(t => t.Id == teacherId))
            return null;

        var awards = await _context.HistoricTitles
            .Where(h => h.WinningTeacherId == teacherId)
            .OrderByDescending(h => h.Pololeti)
            .ThenBy(h => h.TeacherTitleId)
            .Select(h => new { h.TeacherTitleId, h.TeacherTitle.Title, h.Pololeti })
            .ToListAsync();

        return awards
            .Select(a => new TeacherAwardDto(a.TeacherTitleId, a.Title, a.Pololeti, GetPololetiText(a.Pololeti)))
            .ToList();
    }

    // Číslování pololetí je stejné jako u HistoricTitleEntity: 0 = první pololetí 2026/2027.
    // Pololetí neurčuje datum, ale správce: aktuální je to po posledním uzavřeném.
    private async Task<int> GetCurrentPololetiAsync()
    {
        var lastClosed = await _context.ClosedPololeti.MaxAsync(c => (int?)c.Pololeti);
        return lastClosed is null ? 0 : lastClosed.Value + 1;
    }

    private async Task<Dictionary<(int TeacherTitleId, int TeacherId), int>> CountVotesAsync(int pololeti)
        => await _context.TitleVotes
            .Where(v => v.Pololeti == pololeti)
            .GroupBy(v => new { v.TeacherTitleId, v.TeacherId })
            .Select(g => new { g.Key.TeacherTitleId, g.Key.TeacherId, Votes = g.Count() })
            .ToDictionaryAsync(g => (g.TeacherTitleId, g.TeacherId), g => g.Votes);

    // Hlasy drží sdílený zámek (navzájem se neblokují), uzavření výlučný. Uzavření tak počká na
    // rozpracované hlasy a hlas se nikdy nezapíše do pololetí, které se právě uzavírá.
    // Zámek se uvolní s koncem transakce. In-memory DB v testech transakce nepodporuje.
    private async Task<IDbContextTransaction?> BeginPololetiTransactionAsync(bool exclusive)
    {
        if (!_context.Database.IsRelational())
            return null;

        var transaction = await _context.Database.BeginTransactionAsync();
        await _context.Database.ExecuteSqlRawAsync(exclusive
            ? "SELECT pg_advisory_xact_lock({0})"
            : "SELECT pg_advisory_xact_lock_shared({0})", PololetiLockKey);
        return transaction;
    }

    private static bool IsConcurrencyFailure(Exception exception)
    {
        for (var e = (Exception?)exception; e is not null; e = e.InnerException)
        {
            if (e is DbUpdateException)
                return true;
            if (e is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
                return true;
        }

        return false;
    }

    private static string GetPololetiText(int pololeti)
    {
        var startYear = HistoricTitleEntity.StartYear + pololeti / 2;
        return $"{startYear}/{startYear + 1} – {pololeti % 2 + 1}. pololetí";
    }
}
