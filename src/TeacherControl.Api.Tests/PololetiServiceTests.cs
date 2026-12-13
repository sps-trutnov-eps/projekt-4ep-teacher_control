using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Pololeti.Models;
using TeacherControl.Api.Features.Pololeti.Services;

namespace TeacherControl.Api.Tests;

public class PololetiServiceTests
{
    private const int Best = 1;
    private const int Funniest = 2;
    private const int Fairest = 3;

    private const int Nováková = 1;
    private const int Svoboda = 2;
    private const int Dvořáková = 3;

    private readonly AppDbContext _db;
    private readonly PololetiService _service;

    public PololetiServiceTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        _db = new AppDbContext(options);
        _service = new PololetiService(_db);

        _db.Teachers.AddRange(
            new TeacherEntity { Id = Nováková, Name = "Jana Nováková", Mood = 3 },
            new TeacherEntity { Id = Svoboda, Name = "Petr Svoboda", Mood = 3 },
            new TeacherEntity { Id = Dvořáková, Name = "Eva Dvořáková", Mood = 3 });
        _db.TeacherTitles.AddRange(
            new TeacherTitleEntity { Id = Best, Title = "Nejlepší učitel" },
            new TeacherTitleEntity { Id = Funniest, Title = "Nejvtipnější učitel" },
            new TeacherTitleEntity { Id = Fairest, Title = "Nejspravedlivější učitel" });
        for (var i = 1; i <= 5; i++)
            _db.Users.Add(new UserEntity { Id = Student(i), UserName = Student(i) });
        _db.SaveChanges();
    }

    private static string Student(int i) => $"student-{i}";

    private async Task VoteAsync(int student, int teacherId, int titleId)
    {
        var result = await _service.VoteAsync(teacherId, Student(student), titleId);
        Assert.Equal(VoteOutcome.Success, result.Outcome);
    }

    [Fact]
    public async Task Close_RecordsWinnersIncludingTies_AndSkipsCategoriesWithoutVotes()
    {
        // Nejlepší: Nováková 2, Svoboda 1 → Nováková.
        await VoteAsync(1, Nováková, Best);
        await VoteAsync(2, Nováková, Best);
        await VoteAsync(3, Svoboda, Best);
        // Nejvtipnější: Svoboda 1, Dvořáková 1 → oba.
        await VoteAsync(1, Svoboda, Funniest);
        await VoteAsync(2, Dvořáková, Funniest);
        // Nejspravedlivější: bez hlasů → bez vítěze.

        var result = await _service.CloseAsync(0, Student(5));

        Assert.Equal(CloseOutcome.Success, result.Outcome);
        Assert.Equal(new CloseSemesterResponse(0, 1), result.Response);

        var results = await _service.GetResultsAsync(0);
        Assert.NotNull(results);
        Assert.True(results.IsClosed);
        Assert.Equal([Nováková], results.Categories.Single(c => c.TeacherTitleId == Best).WinnerTeacherIds);
        Assert.Equal([Svoboda, Dvořáková], results.Categories.Single(c => c.TeacherTitleId == Funniest).WinnerTeacherIds);
        Assert.Empty(results.Categories.Single(c => c.TeacherTitleId == Fairest).WinnerTeacherIds);
    }

    [Fact]
    public async Task Close_Twice_IsRejectedAndDoesNotDuplicateWinners()
    {
        await VoteAsync(1, Nováková, Best);
        Assert.Equal(CloseOutcome.Success, (await _service.CloseAsync(0, null)).Outcome);

        Assert.Equal(CloseOutcome.AlreadyClosed, (await _service.CloseAsync(0, null)).Outcome);
        Assert.Equal(1, await _db.HistoricTitles.CountAsync());
    }

    [Fact]
    public async Task Close_FutureSemester_IsNotFound()
    {
        Assert.Equal(CloseOutcome.NotFound, (await _service.CloseAsync(1, null)).Outcome);
        Assert.Empty(await _db.ClosedPololeti.ToListAsync());
    }

    [Fact]
    public async Task AfterClose_NewSemesterStartsWithZeroVotes_AndStudentCanVoteAgain()
    {
        await VoteAsync(1, Nováková, Best);
        await _service.CloseAsync(0, null);

        var card = await _service.GetTeacherCardAsync(Nováková, Student(1));
        Assert.NotNull(card);
        Assert.Equal(1, card.Pololeti);
        Assert.All(card.Titles, t => Assert.Equal(0, t.Votes));
        Assert.All(card.Titles, t => Assert.Null(t.MyVoteTeacherId));

        var overview = await _service.GetOverviewAsync(Student(1));
        Assert.Equal(1, overview.Pololeti);
        Assert.All(overview.Categories, c => Assert.Null(c.MyVote));

        await VoteAsync(1, Svoboda, Best);

        // Nový hlas jde do nového pololetí, uzavřené pololetí zůstává beze změny.
        var closed = await _service.GetResultsAsync(0);
        Assert.NotNull(closed);
        var best = closed.Categories.Single(c => c.TeacherTitleId == Best);
        Assert.Equal(1, best.Ranking.Single(r => r.TeacherId == Nováková).Votes);
        Assert.Equal(0, best.Ranking.Single(r => r.TeacherId == Svoboda).Votes);
        Assert.Equal([Nováková], best.WinnerTeacherIds);
    }

    [Fact]
    public async Task Overview_ShowsWhereStudentVoted_AndFollowsMovedVote()
    {
        await VoteAsync(1, Nováková, Best);
        await VoteAsync(1, Svoboda, Funniest);
        await VoteAsync(1, Dvořáková, Best);

        var overview = await _service.GetOverviewAsync(Student(1));

        Assert.Equal(0, overview.Pololeti);
        Assert.Equal(new MyVoteDto(Dvořáková, "Eva Dvořáková"), overview.Categories.Single(c => c.TeacherTitleId == Best).MyVote);
        Assert.Equal(new MyVoteDto(Svoboda, "Petr Svoboda"), overview.Categories.Single(c => c.TeacherTitleId == Funniest).MyVote);
        Assert.Null(overview.Categories.Single(c => c.TeacherTitleId == Fairest).MyVote);
    }

    [Fact]
    public async Task Results_OpenSemester_HasCompetitionRankingAndNoWinners()
    {
        await VoteAsync(1, Svoboda, Best);
        await VoteAsync(2, Svoboda, Best);
        await VoteAsync(3, Nováková, Best);
        await VoteAsync(4, Dvořáková, Best);

        var results = await _service.GetResultsAsync(0);

        Assert.NotNull(results);
        Assert.False(results.IsClosed);
        var best = results.Categories.Single(c => c.TeacherTitleId == Best);
        Assert.Empty(best.WinnerTeacherIds);
        // Shoda = stejné pořadí, další se přeskočí; při shodě podle jména (česky).
        Assert.Equal(
            [(Svoboda, 2, 1), (Dvořáková, 1, 2), (Nováková, 1, 2)],
            best.Ranking.Select(r => (r.TeacherId, r.Votes, r.Rank)));
    }

    [Fact]
    public async Task Results_UnknownSemester_IsNull()
    {
        Assert.Null(await _service.GetResultsAsync(1));
        Assert.Null(await _service.GetResultsAsync(-1));
    }

    [Fact]
    public async Task Semesters_ListCurrentFirstThenClosedNewestFirst()
    {
        await _service.CloseAsync(0, null);
        await _service.CloseAsync(1, null);

        var semesters = await _service.GetSemestersAsync();

        Assert.Equal(
            [
                new SemesterDto(2, "2027/2028 – 1. pololetí", false),
                new SemesterDto(1, "2026/2027 – 2. pololetí", true),
                new SemesterDto(0, "2026/2027 – 1. pololetí", true)
            ],
            semesters);
    }

    [Fact]
    public async Task Awards_ComeOnlyFromClosedSemesters()
    {
        await VoteAsync(1, Nováková, Best);
        await _service.CloseAsync(0, null);
        // Průběžné vedení v otevřeném pololetí se nepočítá.
        await VoteAsync(1, Nováková, Funniest);

        var awards = await _service.GetTeacherAwardsAsync(Nováková);

        Assert.Equal([new TeacherAwardDto(Best, "Nejlepší učitel", 0, "2026/2027 – 1. pololetí")], awards);
        Assert.Equal([], await _service.GetTeacherAwardsAsync(Svoboda));
        Assert.Null(await _service.GetTeacherAwardsAsync(999));
    }
}
