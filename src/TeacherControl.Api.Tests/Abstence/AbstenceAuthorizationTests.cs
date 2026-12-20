using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using TeacherControl.Api.Features.Abstence.Controllers;

namespace TeacherControl.Api.Tests.Abstence;

/// <summary>
/// Bez databáze: každá akce Abstence musí vyžadovat přihlášení ([Authorize] na akci nebo na controlleru),
/// takže nepřihlášený uživatel nedostane žádná data o učitelích ani nemůže zapisovat.
/// </summary>
public class AbstenceAuthorizationTests
{
    public static TheoryData<string> Actions => new()
    {
        nameof(AbstenceController.GetTeachers),
        nameof(AbstenceController.GetTeacher),
        nameof(AbstenceController.GetLateArrivals),
        nameof(AbstenceController.SubmitLateArrival),
        nameof(AbstenceController.SubmitMood),
    };

    [Theory]
    [MemberData(nameof(Actions))]
    public void Action_RequiresAuthorization(string actionName)
    {
        var method = typeof(AbstenceController).GetMethod(actionName, BindingFlags.Public | BindingFlags.Instance);

        Assert.NotNull(method);
        Assert.True(
            method.GetCustomAttribute<AuthorizeAttribute>() is not null
            || typeof(AbstenceController).GetCustomAttribute<AuthorizeAttribute>() is not null,
            $"{actionName} nemá [Authorize].");
        Assert.Null(method.GetCustomAttribute<AllowAnonymousAttribute>());
    }
}
