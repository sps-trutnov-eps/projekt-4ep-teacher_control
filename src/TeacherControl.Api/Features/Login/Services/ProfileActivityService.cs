using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Login.DTOs;

namespace TeacherControl.Api.Features.Login.Services;

public class ProfileActivityService
{
    private readonly AppDbContext _db;

    public ProfileActivityService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<UserActivityResponse> GetUserActivityAsync(
        string userId,
        CancellationToken cancellationToken = default)
    {
        var reviews = await _db.TextReviews
            .AsNoTracking()
            .Where(r => r.AuthorId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.Id)
            .Select(r => new UserReviewActivityDto(
                r.Id,
                r.TeacherId,
                r.Teacher.Name,
                r.Content,
                r.CreatedAt,
                r.UpdatedAt))
            .ToListAsync(cancellationToken);

        var rawVotes = await _db.TitleVotes
            .AsNoTracking()
            .Where(v => v.StudentId == userId)
            .OrderByDescending(v => v.Pololeti)
            .ThenByDescending(v => v.VotedOn)
            .Select(v => new
            {
                v.TeacherTitleId,
                Title = v.TeacherTitle.Title,
                v.TeacherId,
                TeacherName = v.Teacher.Name,
                v.Pololeti,
                v.VotedOn
            })
            .ToListAsync(cancellationToken);

        var pololetiVotes = rawVotes
            .Select(v => new UserPololetiVoteActivityDto(
                v.TeacherTitleId,
                v.Title,
                v.TeacherId,
                v.TeacherName,
                v.Pololeti,
                FormatPololetiText(v.Pololeti),
                v.VotedOn))
            .ToList();

        // TeacherQuoteEntity v entitním modelu zatím nemá vazbu na autora.
        var bingoQuotes = Array.Empty<UserBingoQuoteActivityDto>();

        return new UserActivityResponse(reviews, pololetiVotes, bingoQuotes);
    }

    private static string FormatPololetiText(int pololeti)
    {
        var startYear = HistoricTitleEntity.StartYear + (pololeti / 2);
        return $"{startYear}/{startYear + 1} – {(pololeti % 2) + 1}. pololetí";
    }
}
