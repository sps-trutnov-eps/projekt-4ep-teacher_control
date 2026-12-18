using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.TeacherBingo.Models;

namespace TeacherControl.Api.Features.TeacherBingo.Services;

public sealed partial class TeacherBingoService
{
    public async Task<IReadOnlyList<BingoTeacherDto>> GetTeachersAsync(CancellationToken cancellationToken)
    {
        return await db.Teachers
            .AsNoTracking()
            .OrderBy(teacher => teacher.Name)
            .Select(teacher => new BingoTeacherDto(teacher.Id.ToString(), teacher.Name))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TeacherQuoteDto>> GetQuotesAsync(
        int? teacherId,
        CancellationToken cancellationToken)
    {
        var query = db.TeacherQuotes
            .AsNoTracking()
            .Include(quote => quote.Teacher)
            .Where(quote => quote.IsActive);
        if (teacherId.HasValue)
            query = query.Where(quote => quote.TeacherId == teacherId.Value);

        var quotes = await query.OrderBy(quote => quote.Id).ToListAsync(cancellationToken);
        return quotes.Select(BingoBoardMapper.MapQuote).ToArray();
    }

    public async Task<TeacherQuoteDto?> CreateQuoteAsync(
        int teacherId,
        string text,
        CancellationToken cancellationToken)
    {
        var teacher = await db.Teachers.FindAsync([teacherId], cancellationToken);
        if (teacher is null)
            return null;

        var quote = new TeacherQuoteEntity
        {
            Quote = text.Trim(),
            TeacherId = teacherId,
            Teacher = teacher,
            IsActive = false
        };
        db.TeacherQuotes.Add(quote);
        await db.SaveChangesAsync(cancellationToken);

        return new TeacherQuoteDto(quote.Id.ToString(), teacherId.ToString(), teacher.Name, quote.Quote);
    }

    public async Task<IReadOnlyList<TeacherQuoteDto>> GetPendingQuotesAsync(CancellationToken cancellationToken)
    {
        var quotes = await db.TeacherQuotes
            .AsNoTracking()
            .Include(quote => quote.Teacher)
            .Where(quote => !quote.IsActive)
            .OrderBy(quote => quote.Id)
            .ToListAsync(cancellationToken);

        return quotes.Select(BingoBoardMapper.MapQuote).ToArray();
    }

    public async Task<TeacherQuoteDto?> ApproveQuoteAsync(int quoteId, CancellationToken cancellationToken)
    {
        var quote = await db.TeacherQuotes
            .Include(item => item.Teacher)
            .FirstOrDefaultAsync(item => item.Id == quoteId, cancellationToken);
        if (quote is null)
            return null;

        quote.IsActive = true;
        await db.SaveChangesAsync(cancellationToken);
        return BingoBoardMapper.MapQuote(quote);
    }

    public async Task<bool> RejectQuoteAsync(int quoteId, CancellationToken cancellationToken)
    {
        var quote = await db.TeacherQuotes.FindAsync([quoteId], cancellationToken);
        if (quote is null)
            return false;

        db.TeacherQuotes.Remove(quote);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
