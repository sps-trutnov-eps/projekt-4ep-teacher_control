using Microsoft.EntityFrameworkCore;

using Npgsql;

using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Reviews.Models;

namespace TeacherControl.Api.Features.Reviews.Services;

public sealed class ReviewsService
{
    private readonly AppDbContext _db;

    public ReviewsService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<ReviewsTeacherResponse>> GetTeachersAsync(
        string userId, string? search, CancellationToken cancellationToken)
    {
        var query = _db.Teachers.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(t => t.Name.ToLower().Contains(term)
                || (t.LoginName != null && t.LoginName.ToLower().Contains(term)));
        }

        var rows = await query.OrderBy(t => t.Name).Select(t => new
        {
            t.Id,
            t.Name,
            Nickname = t.LoginName,
            t.PhotoUrl,
            t.Description,
            AverageRating = _db.Reviews.Where(r => r.TeacherId == t.Id).Select(r => (double?)r.Rating).Average(),
            ReviewCount = _db.TextReviews.Count(r => r.TeacherId == t.Id),
            Likes = _db.TeacherReactions.Count(r => r.TeacherId == t.Id && r.Value == 1),
            Dislikes = _db.TeacherReactions.Count(r => r.TeacherId == t.Id && r.Value == -1),
            MyReaction = _db.TeacherReactions.Where(r => r.TeacherId == t.Id && r.UserId == userId)
                .Select(r => (int?)r.Value).SingleOrDefault()
        }).ToListAsync(cancellationToken);

        return rows.Select(t =>
        {
            var (firstName, lastName) = SplitName(t.Name);
            return new ReviewsTeacherResponse(t.Id, t.Name, firstName, lastName, t.Nickname, t.PhotoUrl,
                t.Description, t.AverageRating, t.ReviewCount, t.Likes, t.Dislikes, t.MyReaction);
        }).ToList();
    }

    public async Task<ReviewsTeacherProfileResponse?> GetTeacherAsync(
        int teacherId, string userId, CancellationToken cancellationToken)
    {
        var teacher = await _db.Teachers.AsNoTracking().Where(t => t.Id == teacherId)
            .Select(t => new
            {
                t.Id,
                t.Name,
                Nickname = t.LoginName,
                t.PhotoUrl,
                t.Description,
                t.Mood,
                AverageRating = _db.Reviews.Where(r => r.TeacherId == t.Id)
                    .Select(r => (double?)r.Rating).Average(),
                ReviewCount = _db.TextReviews.Count(r => r.TeacherId == t.Id),
                Likes = _db.TeacherReactions.Count(r => r.TeacherId == t.Id && r.Value == 1),
                Dislikes = _db.TeacherReactions.Count(r => r.TeacherId == t.Id && r.Value == -1),
                MyReaction = _db.TeacherReactions.Where(r => r.TeacherId == t.Id && r.UserId == userId)
                    .Select(r => (int?)r.Value).SingleOrDefault()
            }).SingleOrDefaultAsync(cancellationToken);
        if (teacher is null) return null;

        var reviews = await GetTeacherReviewsAsync(teacherId, userId, cancellationToken);
        var (firstName, lastName) = SplitName(teacher.Name);
        return new ReviewsTeacherProfileResponse(teacher.Id, teacher.Name, firstName, lastName, teacher.Nickname,
            teacher.PhotoUrl,
            teacher.Description, teacher.Mood, teacher.AverageRating, teacher.ReviewCount, teacher.Likes,
            teacher.Dislikes, teacher.MyReaction, reviews);
    }

    public async Task<List<ReviewsReviewResponse>?> GetReviewsAsync(
        int teacherId, string userId, CancellationToken cancellationToken)
    {
        if (!await _db.Teachers.AnyAsync(t => t.Id == teacherId, cancellationToken)) return null;
        return await GetTeacherReviewsAsync(teacherId, userId, cancellationToken);
    }

    public async Task<ReviewWriteResult> CreateReviewAsync(
        int teacherId, string userId, string content, CancellationToken cancellationToken)
    {
        if (!await _db.Teachers.AnyAsync(t => t.Id == teacherId, cancellationToken))
            return new ReviewWriteResult(ReviewWriteOutcome.TeacherNotFound);
        if (await _db.TextReviews.AnyAsync(r => r.TeacherId == teacherId && r.AuthorId == userId, cancellationToken))
            return new ReviewWriteResult(ReviewWriteOutcome.AlreadyExists);

        var review = new TextReviewEntity
        {
            TeacherId = teacherId,
            AuthorId = userId,
            Content = content.Trim(),
            CreatedAt = DateTime.UtcNow
        };
        _db.TextReviews.Add(review);
        try
        {
            await _db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return new ReviewWriteResult(ReviewWriteOutcome.AlreadyExists);
        }

        return new ReviewWriteResult(ReviewWriteOutcome.Success, ToResponse(review, userId));
    }

    public async Task<ReviewWriteResult> UpdateReviewAsync(
        int reviewId, string userId, string content, CancellationToken cancellationToken)
    {
        var review = await _db.TextReviews.FindAsync([reviewId], cancellationToken);
        if (review is null) return new ReviewWriteResult(ReviewWriteOutcome.ReviewNotFound);
        if (review.AuthorId != userId) return new ReviewWriteResult(ReviewWriteOutcome.Forbidden);

        review.Content = content.Trim();
        review.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
        return new ReviewWriteResult(ReviewWriteOutcome.Success, ToResponse(review, userId));
    }

    public async Task<ReviewWriteOutcome> DeleteReviewAsync(
        int reviewId, string userId, CancellationToken cancellationToken)
    {
        var review = await _db.TextReviews
            .Include(r => r.Author)
            .SingleOrDefaultAsync(r => r.Id == reviewId, cancellationToken);
        if (review is null) return ReviewWriteOutcome.ReviewNotFound;
        if (review.AuthorId != userId) return ReviewWriteOutcome.Forbidden; // TODO: až budou oprávnění, tak povolit adminy

        _db.TextReviews.Remove(review);
        await _db.SaveChangesAsync(cancellationToken);
        return ReviewWriteOutcome.Success;
    }

    public async Task<ReactionResponse?> SetReactionAsync(
        int teacherId, string userId, int value, CancellationToken cancellationToken)
    {
        if (!await _db.Teachers.AnyAsync(t => t.Id == teacherId, cancellationToken)) return null;

        if (value == 0)
        {
            await _db.TeacherReactions.Where(r => r.TeacherId == teacherId && r.UserId == userId)
                .ExecuteDeleteAsync(cancellationToken);
        }
        else
        {
            // Atomický upsert: souběžné kliknutí téhož uživatele nespadne na unikátním klíči.
            await _db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "TeacherReactions" ("TeacherId", "UserId", "Value")
                VALUES ({teacherId}, {userId}, {value})
                ON CONFLICT ("TeacherId", "UserId") DO UPDATE SET "Value" = EXCLUDED."Value"
                """, cancellationToken);
        }

        return await _db.Teachers.Where(t => t.Id == teacherId).Select(t => new ReactionResponse(
            _db.TeacherReactions.Count(r => r.TeacherId == teacherId && r.Value == 1),
            _db.TeacherReactions.Count(r => r.TeacherId == teacherId && r.Value == -1),
            _db.TeacherReactions.Where(r => r.TeacherId == teacherId && r.UserId == userId)
                .Select(r => (int?)r.Value).SingleOrDefault())).SingleAsync(cancellationToken);
    }

    // V tabulce Teachers je jen celé jméno včetně titulů („Mgr. Jan Novák, Ph.D.“).
    // Tituly (slova končící tečkou a vše za čárkou) se zahodí; první slovo = jméno, zbytek = příjmení.
    public static (string FirstName, string LastName) SplitName(string name)
    {
        var withoutPostNominals = name.Split(',', 2)[0];
        var words = withoutPostNominals.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var nameWords = words.Where(w => !w.EndsWith('.')).ToArray();
        if (nameWords.Length == 0) nameWords = words;

        return nameWords.Length switch
        {
            0 => ("", ""),
            1 => (nameWords[0], ""),
            _ => (nameWords[0], string.Join(' ', nameWords[1..]))
        };
    }

    private Task<List<ReviewsReviewResponse>> GetTeacherReviewsAsync(
        int teacherId, string userId, CancellationToken cancellationToken) =>
        _db.TextReviews.AsNoTracking().Where(r => r.TeacherId == teacherId)
            .OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id)
            .Select(r => new ReviewsReviewResponse(r.Id, r.TeacherId, r.Content, r.CreatedAt, r.UpdatedAt, r.AuthorId == userId))
            .ToListAsync(cancellationToken);

    private static ReviewsReviewResponse ToResponse(TextReviewEntity review, string userId) =>
        new(review.Id, review.TeacherId, review.Content, review.CreatedAt, review.UpdatedAt, review.AuthorId == userId);
}
