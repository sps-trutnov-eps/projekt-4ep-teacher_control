namespace TeacherControl.Api.Common.Teachers.Models;

public class TeacherListDto
{
    public required int PageSize { get; set; }
    public required int PageNumber { get; set; }

    /// <summary>Celkový počet učitelů odpovídajících filtru (pro stránkování).</summary>
    public required int TotalCount { get; set; }

    public required List<TeacherDto> Teachers { get; set; }
}
