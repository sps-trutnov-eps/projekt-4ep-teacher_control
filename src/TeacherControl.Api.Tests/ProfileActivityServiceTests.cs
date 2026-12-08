using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Login.Services;

using Xunit;

namespace TeacherControl.Api.Tests;

public class ProfileActivityServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    [Fact]
    public async Task GetUserActivityAsync_ReturnsOnlyAuthorOwnReviewsAndVotes()
    {
        await using var db = CreateDbContext();

        var studentA = new UserEntity
        {
            Id = "student-a",
            UserName = "jan.novak@spstrutnov.cz",
            Email = "jan.novak@spstrutnov.cz",
            FullName = "Jan Novák",
            EmailConfirmed = true
        };
        var studentB = new UserEntity
        {
            Id = "student-b",
            UserName = "petra.mala@spstrutnov.cz",
            Email = "petra.mala@spstrutnov.cz",
            FullName = "Petra Malá",
            EmailConfirmed = true
        };
        var teacher1 = new TeacherEntity { Id = 1, Name = "Jan Šimeček", Mood = 3 };
        var teacher2 = new TeacherEntity { Id = 2, Name = "Jan Nymš", Mood = 4 };
        var title1 = new TeacherTitleEntity { Id = 10, Title = "Učitel roku" };
        var title2 = new TeacherTitleEntity { Id = 11, Title = "Král/královna hlášek" };

        db.Users.AddRange(studentA, studentB);
        db.Teachers.AddRange(teacher1, teacher2);
        db.TeacherTitles.AddRange(title1, title2);

        db.TextReviews.AddRange(
            new TextReviewEntity
            {
                Id = 100,
                TeacherId = teacher1.Id,
                Teacher = teacher1,
                AuthorId = studentA.Id,
                Author = studentA,
                Content = "Výborné hodiny matematiky.",
                CreatedAt = new DateTime(2026, 11, 1, 10, 0, 0, DateTimeKind.Utc)
            },
            new TextReviewEntity
            {
                Id = 101,
                TeacherId = teacher2.Id,
                Teacher = teacher2,
                AuthorId = studentB.Id,
                Author = studentB,
                Content = "Cizí recenze jiného žáka.",
                CreatedAt = new DateTime(2026, 11, 2, 10, 0, 0, DateTimeKind.Utc)
            });

        db.TitleVotes.AddRange(
            new TitleVoteEntity
            {
                StudentId = studentA.Id,
                Student = studentA,
                TeacherTitleId = title1.Id,
                TeacherTitle = title1,
                TeacherId = teacher1.Id,
                Teacher = teacher1,
                Pololeti = 0,
                VotedOn = new DateTime(2026, 11, 5, 12, 30, 0, DateTimeKind.Utc)
            },
            new TitleVoteEntity
            {
                StudentId = studentB.Id,
                Student = studentB,
                TeacherTitleId = title2.Id,
                TeacherTitle = title2,
                TeacherId = teacher2.Id,
                Teacher = teacher2,
                Pololeti = 0,
                VotedOn = new DateTime(2026, 11, 6, 14, 0, 0, DateTimeKind.Utc)
            });

        await db.SaveChangesAsync();

        var service = new ProfileActivityService(db);

        var activityA = await service.GetUserActivityAsync(studentA.Id);
        Assert.Single(activityA.Reviews);
        Assert.Equal("Jan Šimeček", activityA.Reviews[0].TeacherName);
        Assert.Equal("Výborné hodiny matematiky.", activityA.Reviews[0].Content);

        Assert.Single(activityA.PololetiVotes);
        Assert.Equal("Učitel roku", activityA.PololetiVotes[0].Title);
        Assert.Equal("Jan Šimeček", activityA.PololetiVotes[0].TeacherName);
        Assert.Equal("2026/2027 – 1. pololetí", activityA.PololetiVotes[0].PololetiText);

        var activityB = await service.GetUserActivityAsync(studentB.Id);
        Assert.Single(activityB.Reviews);
        Assert.Equal("Cizí recenze jiného žáka.", activityB.Reviews[0].Content);
        Assert.Single(activityB.PololetiVotes);
        Assert.Equal("Král/královna hlášek", activityB.PololetiVotes[0].Title);
    }

    [Fact]
    public async Task GetUserActivityAsync_ReturnsEmptyCollectionsForUserWithoutActivity()
    {
        await using var db = CreateDbContext();
        var service = new ProfileActivityService(db);

        var activity = await service.GetUserActivityAsync("unknown-user");

        Assert.Empty(activity.Reviews);
        Assert.Empty(activity.PololetiVotes);
        Assert.Empty(activity.BingoQuotes);
    }
}
