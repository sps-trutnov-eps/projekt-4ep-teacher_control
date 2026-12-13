namespace TeacherControl.Api.Features.Reviews.Models;

public sealed record ReviewsTeacherResponse(int Id, string Name, string FirstName, string LastName, string? Nickname,
    string? PhotoUrl, string Description,
    double? AverageRating, int ReviewCount, int Likes, int Dislikes, int? MyReaction);
