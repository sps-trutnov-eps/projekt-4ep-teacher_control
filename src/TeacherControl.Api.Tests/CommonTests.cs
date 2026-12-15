using TeacherControl.Api.Common.SchoolTerms.Services;
using TeacherControl.Api.Common.Users;

namespace TeacherControl.Api.Tests;

public class CommonTests
{
    [Theory]
    [InlineData(2026, 9, 1, 0)]
    [InlineData(2027, 1, 31, 0)]
    [InlineData(2027, 2, 1, 1)]
    [InlineData(2027, 8, 31, 1)]
    [InlineData(2027, 9, 1, 2)]
    [InlineData(2025, 12, 1, 0)]
    public void GetPololeti_CountsFromSeptember2026(int year, int month, int day, int expected)
    {
        Assert.Equal(expected, SchoolTermService.GetPololeti(new DateOnly(year, month, day)));
    }

    [Fact]
    public void Get_ReturnsTextAndRange()
    {
        var term = SchoolTermService.Get(3);
        Assert.Equal("2027/2028 – 2. pololetí", term.Text);
        Assert.Equal(new DateOnly(2028, 2, 1), term.StartsOn);
        Assert.Equal(new DateOnly(2028, 8, 31), term.EndsOn);
    }

    [Fact]
    public void ToApiRoles_LowercasesAndAddsDerivedRoles()
    {
        Assert.Equal(["admin"], UserRoles.ToApiRoles(["Admin"], null));
        Assert.Equal(["student"], UserRoles.ToApiRoles([], null));
        Assert.Equal(["teacher"], UserRoles.ToApiRoles([], 5));
        Assert.Equal(["admin", "teacher"], UserRoles.ToApiRoles(["Admin"], 5));
    }
}