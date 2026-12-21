namespace TeacherControl.Api.Features.Rating.Models;

public record CreateReviewResult(CreateReviewStatus Status, ReviewResponse? Review);
