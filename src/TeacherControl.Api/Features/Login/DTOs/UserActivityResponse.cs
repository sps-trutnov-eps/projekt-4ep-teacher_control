namespace TeacherControl.Api.Features.Login.DTOs;

public sealed record UserActivityResponse(
    IReadOnlyList<UserReviewActivityDto> Reviews,
    IReadOnlyList<UserPololetiVoteActivityDto> PololetiVotes,
    IReadOnlyList<UserBingoQuoteActivityDto> BingoQuotes);

public sealed record UserReviewActivityDto(
    int Id,
    int TeacherId,
    string TeacherName,
    string Content,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed record UserPololetiVoteActivityDto(
    int TeacherTitleId,
    string Title,
    int TeacherId,
    string TeacherName,
    int Pololeti,
    string PololetiText,
    DateTime VotedOn);

public sealed record UserBingoQuoteActivityDto(
    int Id,
    int TeacherId,
    string TeacherName,
    string Quote,
    string ApprovalStatus);
