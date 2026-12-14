using TeacherControl.Api.Features.Reviews.Services;

namespace TeacherControl.Api.Tests;

public class ReviewsServiceSplitNameTests
{
    [Theory]
    [InlineData("Jan Novák", "Jan", "Novák")]
    [InlineData("Mgr. Jan Novák", "Jan", "Novák")]
    [InlineData("Ing. Bc. Petr Král", "Petr", "Král")]
    [InlineData("RNDr. Pavel Svoboda, Ph.D.", "Pavel", "Svoboda")]
    [InlineData("Mgr. Jana Nováková Dvořáková", "Jana", "Nováková Dvořáková")]
    [InlineData("  Eva  ", "Eva", "")]
    [InlineData("", "", "")]
    public void SplitName_DropsTitles(string name, string firstName, string lastName)
    {
        var result = ReviewsService.SplitName(name);

        Assert.Equal(firstName, result.FirstName);
        Assert.Equal(lastName, result.LastName);
    }
}
