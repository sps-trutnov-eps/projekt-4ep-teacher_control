namespace TeacherControl.Api.Features.Rating.Models;

public class ReviewResponse
{
    public required int Id { get; set; }
    public required string Title { get; set; }
    public required string Content { get; set; }
    public required int Rating { get; set; }
    public required int TeacherId { get; set; }
}
