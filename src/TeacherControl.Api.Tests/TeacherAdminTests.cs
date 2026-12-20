using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TeacherControl.Api.Common.Teachers.Models;
using TeacherControl.Api.Common.Teachers.Services;
using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Pololeti.Services;

namespace TeacherControl.Api.Tests;

public class TeacherAdminTests
{
    private static AppDbContext CreateDb(string? name = null)
    {
        return new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(name ?? Guid.NewGuid().ToString())
            .Options);
    }

    private static SaveTeacherRequest Request(string name, string? description = null)
    {
        return new SaveTeacherRequest
            { Name = name, Description = description, LoginName = " jnovak ", PhotoUrl = "  " };
    }

    [Fact]
    public async Task CreateTeacher_StoresTrimmedDataWithDefaultMood()
    {
        await using var db = CreateDb();
        var service = new TeacherService(db);

        var result = await service.CreateTeacher(Request("  Jan Novák ", "Matika"), CancellationToken.None);

        Assert.Equal(TeacherWriteOutcome.Success, result.Outcome);
        Assert.Equal("Jan Novák", result.Teacher!.Name);
        Assert.Equal("jnovak", result.Teacher.LoginName);
        Assert.Null(result.Teacher.PhotoUrl);
        Assert.Equal("Matika", result.Teacher.Description);
        Assert.Equal(TeacherService.DefaultMood, result.Teacher.Mood);
        Assert.False(result.Teacher.IsHidden);
        Assert.Equal(1, await db.Teachers.CountAsync());
    }

    [Fact]
    public async Task CreateTeacher_RejectsDuplicateNameIncludingHidden()
    {
        await using var db = CreateDb();
        db.Teachers.Add(new TeacherEntity { Name = "Jan Novák", Mood = 3, IsHidden = true });
        await db.SaveChangesAsync();

        var result = await new TeacherService(db).CreateTeacher(Request("jan novák"), CancellationToken.None);

        Assert.Equal(TeacherWriteOutcome.DuplicateName, result.Outcome);
    }

    [Fact]
    public async Task UpdateTeacher_ChangesProfileButKeepsMood()
    {
        await using var db = CreateDb();
        var teacher = new TeacherEntity { Name = "Jan Novák", Mood = 4.5f };
        db.Teachers.Add(teacher);
        await db.SaveChangesAsync();

        var result = await new TeacherService(db)
            .UpdateTeacher(teacher.Id, Request("Jan Nový", "Fyzika"), CancellationToken.None);

        Assert.Equal(TeacherWriteOutcome.Success, result.Outcome);
        Assert.Equal("Jan Nový", result.Teacher!.Name);
        Assert.Equal("Fyzika", result.Teacher.Description);
        Assert.Equal(4.5f, result.Teacher.Mood);
    }

    [Fact]
    public async Task UpdateTeacher_ReturnsNotFoundAndDuplicate()
    {
        await using var db = CreateDb();
        db.Teachers.AddRange(new TeacherEntity { Name = "A", Mood = 3 }, new TeacherEntity { Name = "B", Mood = 3 });
        await db.SaveChangesAsync();
        var service = new TeacherService(db);
        var a = await db.Teachers.SingleAsync(t => t.Name == "A");

        Assert.Equal(TeacherWriteOutcome.NotFound,
            (await service.UpdateTeacher(999, Request("X"), CancellationToken.None)).Outcome);
        Assert.Equal(TeacherWriteOutcome.DuplicateName,
            (await service.UpdateTeacher(a.Id, Request("B"), CancellationToken.None)).Outcome);
        Assert.Equal(TeacherWriteOutcome.Success,
            (await service.UpdateTeacher(a.Id, Request("A"), CancellationToken.None)).Outcome);
    }

    [Fact]
    public async Task SetHidden_HidesFromListsButKeepsDataForAdmin()
    {
        await using var db = CreateDb();
        db.Teachers.AddRange(new TeacherEntity { Name = "A", Mood = 3 }, new TeacherEntity { Name = "B", Mood = 3 });
        await db.SaveChangesAsync();
        var service = new TeacherService(db);
        var a = await db.Teachers.SingleAsync(t => t.Name == "A");

        var hidden = await service.SetHidden(a.Id, true, CancellationToken.None);
        Assert.True(hidden.Teacher!.IsHidden);

        var list = await service.GetTeachers(1, 100, null, CancellationToken.None);
        Assert.Equal(["B"], list.Teachers.Select(t => t.Name));
        Assert.Equal(1, list.TotalCount);
        Assert.Null(await service.GetTeacher(a.Id, CancellationToken.None));
        Assert.False(await service.TeacherExists(a.Id, CancellationToken.None));

        var adminList = await service.GetTeachers(1, 100, null, true, CancellationToken.None);
        Assert.Equal(2, adminList.TotalCount);
        Assert.NotNull(await service.GetTeacher(a.Id, true, CancellationToken.None));
        Assert.Equal(2, await db.Teachers.CountAsync());

        // Features (tady Pololetí) skrytého učitele taky nevidí.
        var pololeti = new PololetiService(db);
        Assert.Equal(["B"], (await pololeti.GetTeachersAsync()).Select(t => t.Name));
        Assert.Null(await pololeti.GetTeacherCardAsync(a.Id, null));

        await service.SetHidden(a.Id, false, CancellationToken.None);
        Assert.Equal(2, (await service.GetTeachers(1, 100, null, CancellationToken.None)).TotalCount);
    }

    [Fact]
    public async Task SetHidden_UnknownTeacherIsNotFound()
    {
        await using var db = CreateDb();
        var result = await new TeacherService(db).SetHidden(42, true, CancellationToken.None);
        Assert.Equal(TeacherWriteOutcome.NotFound, result.Outcome);
    }

    [Fact]
    public async Task Seeder_SeedsOnlyEmptyDatabaseAndDoesNotRecreateRenamedTeacher()
    {
        var dbName = Guid.NewGuid().ToString();
        var services = new ServiceCollection()
            .AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(dbName))
            .BuildServiceProvider();
        var configuration = new ConfigurationBuilder().Build();

        await DatabaseSeeder.SeedAsync(services, configuration);
        int seededCount;
        await using (var db = CreateDb(dbName))
        {
            seededCount = await db.Teachers.CountAsync();
            Assert.True(seededCount > 0);
            Assert.True(await db.TeacherQuotes.AnyAsync());

            var first = await db.Teachers.OrderBy(t => t.Id).FirstAsync();
            var originalName = first.Name;
            first.Name = "Přejmenovaný učitel";
            await db.SaveChangesAsync();

            await DatabaseSeeder.SeedAsync(services, configuration);

            Assert.Equal(seededCount, await db.Teachers.CountAsync());
            Assert.False(await db.Teachers.AnyAsync(t => t.Name == originalName));
        }
    }
}