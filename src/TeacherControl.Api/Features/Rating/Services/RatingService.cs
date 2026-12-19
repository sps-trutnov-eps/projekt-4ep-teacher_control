using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Rating.DTOs;

namespace TeacherControl.Api.Features.Rating.Services;

public class RatingService
{
    private const string PlaceholderImageUrl = "https://placeholder.img";
    private const int MaxAwards = 5;

    private readonly AppDbContext _db;

    public RatingService(AppDbContext db)
    {
        _db = db;
    }

    // Odkazy vedou na stránky frontendu, upravte je podle jeho routování.
    private static string BingoLink(int boardId) => $"/bingo/{boardId}";

    private static string ReviewLink(int teacherId) => $"/rating/{teacherId}/review";

    public async Task<ReviewResponse> CreateReviewAsync(string studentId, CreateReviewRequest request)
    {
        var teacherExists = await _db.Teachers.AnyAsync(t => t.Id == request.TeacherId);
        if (!teacherExists)
            throw new KeyNotFoundException($"Teacher with id {request.TeacherId} was not found.");

        var review = new ReviewEntity
        {
            Title = request.Title,
            Content = request.Content,
            Rating = request.Rating,
            TeacherId = request.TeacherId,
            Teacher = null!, // EF si dotáhne přes FK, nastavovat navigation ručně není potřeba
            StudentId = studentId,
            Student = null!
        };

        _db.Reviews.Add(review);
        await _db.SaveChangesAsync();

        return MapToResponse(review);
    }

    public async Task<float> GetAverageRatingAsync(int teacherId)
    {
        var ratings = await _db.Reviews
            .Where(r => r.TeacherId == teacherId)
            .Select(r => r.Rating)
            .ToListAsync();

        return ratings.Count == 0 ? 0f : ratings.Average();
    }

    public async Task<List<TeacherListItemResponse>> GetTeachersAsync()
    {
        var teachers = await _db.Teachers
            .OrderBy(t => t.Name)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.PhotoUrl,
                Average = t.Reviews.Average(r => (double?)r.Rating) ?? 0
            })
            .ToListAsync();

        return teachers
            .Select(t => new TeacherListItemResponse
            {
                Id = t.Id,
                FullName = t.Name,
                ImageUrl = string.IsNullOrWhiteSpace(t.PhotoUrl) ? PlaceholderImageUrl : t.PhotoUrl,
                Review = Math.Clamp(RoundToInt(t.Average), 1, 5)
            })
            .ToList();
    }

    public async Task<TeacherProfileResponse> GetTeacherProfileAsync(int teacherId, string userId)
    {
        var teacher = await _db.Teachers.FindAsync(teacherId);
        if (teacher is null)
            throw new KeyNotFoundException($"Teacher with id {teacherId} was not found.");

        var abstention = await CalculateAbstentionAsync(teacherId);
        var longestLateArrival = await GetLongestLateArrivalAsync(teacherId);
        var binginess = await CalculateBinginessAsync(teacherId);
        var bingoOfDay = await GetBingoOfDayAsync(teacherId, userId);
        var awards = await GetAwardsAsync(teacherId);
        var userReviewed = await GetUserReviewAsync(teacherId, userId);

        return new TeacherProfileResponse
        {
            Bio = teacher.Description,
            Abstention = RoundToInt(abstention),
            LongestLateArrival = longestLateArrival,
            Binginess = RoundToInt(binginess),
            BingoOfDay = bingoOfDay,
            Mood = Math.Clamp(RoundToInt(teacher.Mood), 1, 5),
            Awards = awards,
            UserReviewed = userReviewed
        };
    }

    /// <summary>
    /// ((součet pozdních příchodů učitele / největší součet mezi všemi učiteli) - 1) * -5
    /// = 5 pro učitele bez absence, 0 pro učitele s největší absencí.
    /// </summary>
    private async Task<float> CalculateAbstentionAsync(int teacherId)
    {
        // Sumu intervalů počítáme v paměti (přes Ticks), aby nezáleželo na tom,
        // jak umí provider přeložit Sum() nad TimeSpan.
        var arrivals = await _db.LateArrivals
            .Select(a => new { a.TeacherId, a.TimeSpan })
            .ToListAsync();

        var totals = arrivals
            .GroupBy(a => a.TeacherId)
            .ToDictionary(g => g.Key, g => g.Sum(a => a.TimeSpan.Ticks));

        var max = totals.Count == 0 ? 0L : totals.Values.Max();
        if (max == 0)
            return 5f; // nikdo nemá absenci -> dělení nulou nehrozí

        var mine = totals.GetValueOrDefault(teacherId);
        return (float)(((double)mine / max - 1) * -5);
    }

    private async Task<LongestLateArrivalResponse?> GetLongestLateArrivalAsync(int teacherId)
    {
        var longest = await _db.LateArrivals
            .Where(a => a.TeacherId == teacherId)
            .OrderByDescending(a => a.TimeSpan)
            .Select(a => new { a.TimeSpan, a.Date })
            .FirstOrDefaultAsync();

        if (longest is null)
            return null;

        return new LongestLateArrivalResponse
        {
            Time = RoundToInt(longest.TimeSpan.TotalMinutes),
            Date = longest.Date
        };
    }

    /// <summary>
    /// (odškrtnuté hlášky učitele / nejvíc odškrtnutých hlášek u jednoho učitele) * 5
    /// </summary>
    private async Task<float> CalculateBinginessAsync(int teacherId)
    {
        var counts = await _db.BingoBoardQuotes
            .Where(q => q.Marked)
            .GroupBy(q => q.Quote.TeacherId)
            .Select(g => new { TeacherId = g.Key, Count = g.Count() })
            .ToListAsync();

        var max = counts.Count == 0 ? 0 : counts.Max(c => c.Count);
        if (max == 0)
            return 0f;

        var mine = counts.FirstOrDefault(c => c.TeacherId == teacherId)?.Count ?? 0;
        return (float)mine / max * 5f;
    }

    /// <summary>
    /// Hláška učitele z dnešního bingo uživatele, odškrtnutá hláška má přednost.
    /// </summary>
    private async Task<BingoOfDayResponse> GetBingoOfDayAsync(int teacherId, string userId)
    {
        var today = DateOnly.FromDateTime(DateTime.Now);

        var entry = await _db.BingoBoardQuotes
            .Where(q => q.BingoBoard.Date == today
                && q.BingoBoard.StudentId == userId
                && q.Quote.TeacherId == teacherId)
            .OrderByDescending(q => q.Marked)
            .ThenBy(q => q.Position)
            .Select(q => new { q.BingoBoardId, Content = q.Quote.Quote })
            .FirstOrDefaultAsync();

        if (entry is null)
            return new BingoOfDayResponse { Exists = false, Content = "", Link = "" };

        return new BingoOfDayResponse
        {
            Exists = true,
            Content = entry.Content,
            Link = BingoLink(entry.BingoBoardId)
        };
    }

    /// <summary>
    /// Ocenění = kategorie + pololetí, ve kterých má učitel nejvíc hlasů (při shodě ho dostanou všichni).
    /// Vrací nejvýše <see cref="MaxAwards"/> nejnovějších.
    /// </summary>
    private async Task<List<TeacherAwardResponse>> GetAwardsAsync(int teacherId)
    {
        var votes = await _db.TitleVotes
            .GroupBy(v => new { v.TeacherTitleId, v.Pololeti, v.TeacherId })
            .Select(g => new { g.Key.TeacherTitleId, g.Key.Pololeti, g.Key.TeacherId, Votes = g.Count() })
            .ToListAsync();

        var won = votes
            .GroupBy(v => new { v.TeacherTitleId, v.Pololeti })
            .Where(g => g.Any(v => v.TeacherId == teacherId && v.Votes == g.Max(x => x.Votes)))
            .Select(g => g.Key)
            .OrderByDescending(w => w.Pololeti)
            .Take(MaxAwards)
            .ToList();

        if (won.Count == 0)
            return new List<TeacherAwardResponse>();

        var titleIds = won.Select(w => w.TeacherTitleId).Distinct().ToList();
        var titles = await _db.TeacherTitles
            .Where(t => titleIds.Contains(t.Id))
            .ToDictionaryAsync(t => t.Id, t => t.Title);

        return won
            .Select(w => new TeacherAwardResponse
            {
                Award = titles[w.TeacherTitleId],
                Year = w.Pololeti // 0 = rok 2026
            })
            .ToList();
    }

    /// <summary>
    /// Poslední hodnocení učitele od přihlášeného uživatele.
    /// </summary>
    private async Task<UserReviewResponse> GetUserReviewAsync(int teacherId, string userId)
    {
        var review = await _db.Reviews
            .Where(r => r.TeacherId == teacherId && r.StudentId == userId)
            .OrderByDescending(r => r.Id)
            .Select(r => new { r.Rating })
            .FirstOrDefaultAsync();

        if (review is null)
            return new UserReviewResponse { Did = false, Rating = 0, Link = "" };

        return new UserReviewResponse
        {
            Did = true,
            Rating = Math.Clamp(RoundToInt(review.Rating), 1, 5),
            Link = ReviewLink(teacherId)
        };
    }

    public async Task<ReviewResponse> UpdateReviewAsync(int reviewId, UpdateReviewRequest request)
    {
        var review = await _db.Reviews.FindAsync(reviewId);
        if (review is null)
            throw new KeyNotFoundException($"Review with id {reviewId} was not found.");

        review.Title = request.Title;
        review.Content = request.Content;
        review.Rating = request.Rating;

        await _db.SaveChangesAsync();

        return MapToResponse(review);
    }

    public async Task DeleteReviewAsync(int reviewId)
    {
        var review = await _db.Reviews.FindAsync(reviewId);
        if (review is null)
            throw new KeyNotFoundException($"Review with id {reviewId} was not found.");

        _db.Reviews.Remove(review);
        await _db.SaveChangesAsync();
    }

    private static int RoundToInt(double value) => (int)Math.Round(value, MidpointRounding.AwayFromZero);

    private static ReviewResponse MapToResponse(ReviewEntity review) => new()
    {
        Id = review.Id,
        Title = review.Title,
        Content = review.Content,
        Rating = review.Rating,
        TeacherId = review.TeacherId,
        StudentId = review.StudentId
    };
}
