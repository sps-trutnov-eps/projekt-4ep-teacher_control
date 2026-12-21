using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

using Npgsql;

using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Rating.Models;

namespace TeacherControl.Api.Features.Rating.Services;

public class RatingService
{
    private const int AwardSlots = 5;

    // Maxima přes všechny učitele se mění pomalu, stačí je přepočítat jednou za pár minut.
    private static readonly TimeSpan MaxCacheDuration = TimeSpan.FromMinutes(5);

    private static readonly TimeZoneInfo PragueTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");

    private static readonly MemoryCache Cache = new(new MemoryCacheOptions());

    private readonly AppDbContext _db;

    public RatingService(AppDbContext db)
    {
        _db = db;
    }

    // Odkazy vedou na stránky frontendu, upravte je podle jeho routování.
    private static string ReviewLink(int teacherId) => $"/rating/{teacherId}/review";

    private static string LateArrivalLink(int lateArrivalId) => $"/abstence/{lateArrivalId}";

    private static string MoodLink(int teacherId) => $"/rating/{teacherId}/mood";

    private static string BingoQuoteLink(int quoteId) => $"/bingo/quote/{quoteId}";

    private static string AwardLink(int pololeti) => $"/pololeti/{pololeti}";

    public async Task<CreateReviewResult> CreateReviewAsync(string studentId, CreateReviewRequest request)
    {
        var teacherExists = await _db.Teachers.AnyAsync(t => t.Id == request.TeacherId);
        if (!teacherExists)
            return new CreateReviewResult(CreateReviewStatus.TeacherNotFound, null);

        var alreadyReviewed = await _db.Reviews
            .AnyAsync(r => r.TeacherId == request.TeacherId && r.StudentId == studentId);
        if (alreadyReviewed)
            return new CreateReviewResult(CreateReviewStatus.AlreadyReviewed, null);

        var review = new ReviewEntity
        {
            Title = request.Title.Trim(),
            Content = request.Content.Trim(),
            Rating = request.Rating,
            TeacherId = request.TeacherId,
            Teacher = null!, // EF si dotáhne přes FK, nastavovat navigation ručně není potřeba
            StudentId = studentId,
            Student = null!
        };

        _db.Reviews.Add(review);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Vyvolá až unikátní index (TeacherId, StudentId), pokud ho databáze má, i při souběžných požadavcích.
            return new CreateReviewResult(CreateReviewStatus.AlreadyReviewed, null);
        }

        return new CreateReviewResult(CreateReviewStatus.Created, MapToResponse(review));
    }

    public async Task<ReviewResponse?> GetReviewAsync(int reviewId)
    {
        var review = await _db.Reviews
            .Where(r => r.Id == reviewId)
            .Select(r => new { r.Id, r.Title, r.Content, r.Rating, r.TeacherId })
            .FirstOrDefaultAsync();

        if (review is null)
            return null;

        return new ReviewResponse
        {
            Id = review.Id,
            Title = review.Title,
            Content = review.Content,
            Rating = RoundToInt(review.Rating),
            TeacherId = review.TeacherId
        };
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
                Average = t.Reviews.Average(r => (double?)r.Rating)
            })
            .ToListAsync();

        return teachers
            .Select(t => new TeacherListItemResponse
            {
                Id = t.Id,
                FullName = t.Name,
                ImageUrl = t.PhotoUrl ?? string.Empty,
                Review = t.Average is null ? 0 : Math.Clamp(RoundToInt(t.Average.Value), 1, 5)
            })
            .ToList();
    }

    public async Task<TeacherProfileResponse?> GetTeacherProfileAsync(int teacherId, string userId)
    {
        var teacher = await _db.Teachers.FindAsync(teacherId);
        if (teacher is null)
            return null;

        var today = TodayInPrague();
        var yearStart = new DateOnly(today.Year, 1, 1);
        var yearEnd = yearStart.AddYears(1);

        var userReviewed = await GetUserReviewAsync(teacherId, userId);
        var abstention = await CalculateAbstentionAsync(teacherId, yearStart, yearEnd);
        var longestLateArrival = await GetLongestLateArrivalAsync(teacherId);
        var binginess = await CalculateBinginessAsync(teacherId, yearStart, yearEnd);
        var bingoOfDay = await GetBingoOfDayAsync(teacherId, today);
        var awards = await GetAwardsAsync(teacherId);

        return new TeacherProfileResponse
        {
            Bio = teacher.Description ?? string.Empty,
            UserReviewed = userReviewed,
            Abstention = abstention,
            LongestLateArrival = longestLateArrival,
            Mood = new MoodResponse
            {
                Content = Math.Clamp(RoundToInt(teacher.Mood), 1, 5),
                Link = MoodLink(teacherId)
            },
            Binginess = binginess,
            BingoOfDay = bingoOfDay,
            Awards = awards
        };
    }

    private async Task<UserReviewResponse> GetUserReviewAsync(int teacherId, string userId)
    {
        var review = await _db.Reviews
            .Where(r => r.TeacherId == teacherId && r.StudentId == userId)
            .OrderByDescending(r => r.Id)
            .Select(r => new { r.Rating })
            .FirstOrDefaultAsync();

        if (review is null)
            return new UserReviewResponse { Did = false, Rating = 0, Link = string.Empty };

        return new UserReviewResponse
        {
            Did = true,
            Rating = Math.Clamp(RoundToInt(review.Rating), 1, 5),
            Link = ReviewLink(teacherId)
        };
    }

    /// <summary>
    /// 1 až 5: 5 - 4 * (zameškaná doba učitele letos / největší zameškaná doba letos).
    /// </summary>
    private async Task<int> CalculateAbstentionAsync(int teacherId, DateOnly from, DateOnly to)
    {
        var maxSeconds = await GetCachedMaxAsync($"max-late-seconds:{from.Year}", () =>
            _db.LateArrivals
                .Where(a => a.Date >= from && a.Date < to)
                .GroupBy(a => a.TeacherId)
                .Select(g => g.Sum(a => a.TimeSpan.TotalSeconds))
                .OrderByDescending(total => total)
                .FirstOrDefaultAsync());

        if (maxSeconds <= 0)
            return 5; // nikdo letos nezameškal nic, dělení nulou nehrozí

        var mySeconds = await _db.LateArrivals
            .Where(a => a.TeacherId == teacherId && a.Date >= from && a.Date < to)
            .SumAsync(a => a.TimeSpan.TotalSeconds);

        return Math.Clamp(RoundToInt(5 - 4 * (mySeconds / maxSeconds)), 1, 5);
    }

    private async Task<LongestLateArrivalResponse> GetLongestLateArrivalAsync(int teacherId)
    {
        var longest = await _db.LateArrivals
            .Where(a => a.TeacherId == teacherId)
            .OrderByDescending(a => a.TimeSpan)
            .ThenByDescending(a => a.Date)
            .Select(a => new { a.Id, a.TimeSpan, a.Date })
            .FirstOrDefaultAsync();

        if (longest is null)
            return new LongestLateArrivalResponse { Time = 0, Date = null, Link = string.Empty };

        return new LongestLateArrivalResponse
        {
            Time = RoundToInt(longest.TimeSpan.TotalMinutes),
            Date = longest.Date,
            Link = LateArrivalLink(longest.Id)
        };
    }

    /// <summary>
    /// 1 až 5: (odškrtnuté hlášky učitele letos / nejvíc odškrtnutých hlášek u jednoho učitele letos) * 5,
    /// 1 pokud letos nikdo nebingoval.
    /// </summary>
    private async Task<int> CalculateBinginessAsync(int teacherId, DateOnly from, DateOnly to)
    {
        var maxMarked = await GetCachedMaxAsync($"max-marked-quotes:{from.Year}", async () =>
            (double)await _db.BingoBoardQuotes
                .Where(q => q.Marks.Any() && q.BingoBoard.Date >= from && q.BingoBoard.Date < to)
                .GroupBy(q => q.Quote.TeacherId)
                .Select(g => g.Count())
                .OrderByDescending(count => count)
                .FirstOrDefaultAsync());

        if (maxMarked <= 0)
            return 1;

        var myMarked = await _db.BingoBoardQuotes
            .CountAsync(q => q.Marks.Any()
                && q.Quote.TeacherId == teacherId
                && q.BingoBoard.Date >= from
                && q.BingoBoard.Date < to);

        return Math.Clamp(RoundToInt(myMarked / maxMarked * 5), 1, 5);
    }

    /// <summary>
    /// Nejvíckrát odškrtnutá hláška učitele dnes.
    /// </summary>
    private async Task<BingoOfDayResponse> GetBingoOfDayAsync(int teacherId, DateOnly today)
    {
        var top = await _db.BingoBoardQuotes
            .Where(q => q.Marks.Any() && q.Quote.TeacherId == teacherId && q.BingoBoard.Date == today)
            .GroupBy(q => new { q.QuoteId, q.Quote.Quote })
            .Select(g => new { g.Key.QuoteId, Content = g.Key.Quote, Count = g.Count() })
            .OrderByDescending(x => x.Count)
            .ThenBy(x => x.QuoteId)
            .FirstOrDefaultAsync();

        if (top is null)
            return new BingoOfDayResponse { Exists = false, Content = string.Empty, Link = string.Empty };

        return new BingoOfDayResponse
        {
            Exists = true,
            Content = top.Content,
            Link = BingoQuoteLink(top.QuoteId)
        };
    }

    /// <summary>
    /// Ocenění = kategorie + pololetí, ve kterých má učitel nejvíc hlasů (při shodě ho dostanou všichni).
    /// Vrací přesně <see cref="AwardSlots"/> položek, chybějící jsou prázdné.
    /// </summary>
    private async Task<List<TeacherAwardResponse>> GetAwardsAsync(int teacherId)
    {
        // Hlasy učitele podle kategorie a pololetí, nejnovější první.
        var candidates = await _db.TitleVotes
            .Where(v => v.TeacherId == teacherId)
            .GroupBy(v => new { v.TeacherTitleId, v.Pololeti })
            .Select(g => new { g.Key.TeacherTitleId, g.Key.Pololeti, Votes = g.Count() })
            .OrderByDescending(x => x.Pololeti)
            .ThenBy(x => x.TeacherTitleId)
            .ToListAsync();

        var won = new List<(int TeacherTitleId, int Pololeti)>();
        foreach (var candidate in candidates)
        {
            // Nejvíc hlasů, které v dané kategorii a pololetí dostal kterýkoli učitel.
            var bestVotes = await _db.TitleVotes
                .Where(v => v.TeacherTitleId == candidate.TeacherTitleId && v.Pololeti == candidate.Pololeti)
                .GroupBy(v => v.TeacherId)
                .Select(g => g.Count())
                .OrderByDescending(count => count)
                .FirstOrDefaultAsync();

            if (candidate.Votes == bestVotes)
                won.Add((candidate.TeacherTitleId, candidate.Pololeti));

            if (won.Count == AwardSlots)
                break;
        }

        var titleIds = won.Select(w => w.TeacherTitleId).Distinct().ToList();
        var titles = await _db.TeacherTitles
            .Where(t => titleIds.Contains(t.Id))
            .ToDictionaryAsync(t => t.Id, t => t.Title);

        var awards = won
            .Select(w => new TeacherAwardResponse
            {
                Award = titles[w.TeacherTitleId],
                Year = w.Pololeti, // 0 = rok 2026
                Link = AwardLink(w.Pololeti)
            })
            .ToList();

        while (awards.Count < AwardSlots)
            awards.Add(new TeacherAwardResponse { Award = string.Empty, Year = 0, Link = string.Empty });

        return awards;
    }

    private static DateOnly TodayInPrague() =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, PragueTimeZone));

    private static async Task<double> GetCachedMaxAsync(string key, Func<Task<double>> factory) =>
        await Cache.GetOrCreateAsync(key, entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = MaxCacheDuration;
            return factory();
        });

    private static int RoundToInt(double value) => (int)Math.Round(value, MidpointRounding.AwayFromZero);

    private static ReviewResponse MapToResponse(ReviewEntity review) => new()
    {
        Id = review.Id,
        Title = review.Title,
        Content = review.Content,
        Rating = RoundToInt(review.Rating),
        TeacherId = review.TeacherId
    };
}
