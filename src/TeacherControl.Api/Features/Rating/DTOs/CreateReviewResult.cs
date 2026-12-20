namespace TeacherControl.Api.Features.Rating.Models;

public enum CreateReviewStatus
{
    Created,
    TeacherNotFound,
    AlreadyReviewed
}

public record CreateReviewResult(CreateReviewStatus Status, ReviewResponse? Review);
