using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;
using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;

namespace TeacherControl.Api.Tests.Abstence;

/// <summary>
/// Zjistí (jednou za běh), jestli je dostupná PostgreSQL. Připojení: proměnná prostředí
/// TEST_POSTGRES_CONNECTION (účet musí smět zakládat databáze), jinak výchozí lokální databáze
/// z docker/db-only.docker-compose.yaml.
/// </summary>
public static class PostgresAvailability
{
    public const string ConnectionEnvVar = "TEST_POSTGRES_CONNECTION";

    private const string DefaultConnection =
        "Host=localhost;Port=5432;Database=postgres;Username=control;Password=TeacherControl123!";

    private static readonly Lazy<string?> BaseConnection = new(Probe);

    /// <summary>Připojení na běžící PostgreSQL, nebo null, pokud žádná není.</summary>
    public static string? Connection => BaseConnection.Value;

    public static bool IsAvailable => Connection is not null;

    private static string? Probe()
    {
        var connection = Environment.GetEnvironmentVariable(ConnectionEnvVar) is { Length: > 0 } fromEnv
            ? fromEnv
            : DefaultConnection;
        try
        {
            var builder = new NpgsqlConnectionStringBuilder(connection) { Timeout = 2, Pooling = false };
            using var probe = new NpgsqlConnection(builder.ConnectionString);
            probe.Open();
            return connection;
        }
        catch (Exception ex) when (ex is NpgsqlException or InvalidOperationException or ArgumentException
                                       or System.Net.Sockets.SocketException or TimeoutException)
        {
            return null;
        }
    }
}

/// <summary>
/// Test, který potřebuje skutečnou PostgreSQL (atomický ExecuteUpdate, transakce, souběh, check constraint).
/// Bez dostupné databáze (např. na CI) se přeskočí místo pádu.
/// </summary>
public sealed class PostgresFactAttribute : FactAttribute
{
    public PostgresFactAttribute()
    {
        if (!PostgresAvailability.IsAvailable)
        {
            Skip = "Vyžaduje běžící PostgreSQL (docker compose -f docker/db-only.docker-compose.yaml up -d " +
                   $"nebo proměnná {PostgresAvailability.ConnectionEnvVar}).";
        }
    }
}

/// <summary>
/// Databáze pro testy Abstence: když běží PostgreSQL, použije se dočasná databáze se skutečnými
/// migracemi (smaže se po testech); jinak in-memory EF Core jako u testů loginu, takže sada
/// funguje i bez databáze. Testy závislé na skutečném SQL mají [PostgresFact].
/// </summary>
public sealed class AbstenceDbFixture : IAsyncLifetime
{
    private readonly string _inMemoryName = $"abstence-tests-{Guid.NewGuid():N}";
    private string? _postgresConnection;

    public bool UsesPostgres => _postgresConnection is not null;

    public async Task InitializeAsync()
    {
        if (PostgresAvailability.Connection is not { } baseConnection)
            return;

        _postgresConnection = new NpgsqlConnectionStringBuilder(baseConnection)
        {
            Database = $"teacher_control_tests_{Guid.NewGuid():N}",
            Timeout = 5,
        }.ConnectionString;

        await using var context = CreateContext();
        await context.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        if (_postgresConnection is null)
            return;

        NpgsqlConnection.ClearAllPools();
        await using var context = CreateContext();
        await context.Database.EnsureDeletedAsync();
    }

    /// <summary>Nový kontext — každý požadavek v produkci má vlastní scoped kontext.</summary>
    public AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>();
        if (_postgresConnection is not null)
        {
            options.UseNpgsql(_postgresConnection);
        }
        else
        {
            options.UseInMemoryDatabase(_inMemoryName)
                // Služba otevírá transakci; in-memory provider ji jen ignoruje.
                .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning));
        }

        return new AppDbContext(options.Options);
    }

    public async Task<TeacherEntity> SeedTeacherAsync()
    {
        await using var context = CreateContext();
        var teacher = new TeacherEntity { Name = $"Učitel {Guid.NewGuid():N}", Mood = 3 };
        context.Teachers.Add(teacher);
        await context.SaveChangesAsync();
        return teacher;
    }

    public async Task<UserEntity> SeedStudentAsync()
    {
        await using var context = CreateContext();
        var name = $"student-{Guid.NewGuid():N}";
        var student = new UserEntity
        {
            UserName = name,
            NormalizedUserName = name.ToUpperInvariant(),
            Email = $"{name}@example.com",
            NormalizedEmail = $"{name}@example.com".ToUpperInvariant(),
        };
        context.Users.Add(student);
        await context.SaveChangesAsync();
        return student;
    }

    /// <summary>Posune poslední zápis do minulosti, aby se nemuselo čekat 30 minut (jen PostgreSQL).</summary>
    public async Task SetLastSubmissionsAsync(int teacherId, DateTime? lateArrivalAt, DateTime? moodAt)
    {
        await using var context = CreateContext();
        await context.Teachers
            .Where(t => t.Id == teacherId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.LastLateArrivalSubmissionAt, lateArrivalAt)
                .SetProperty(t => t.LastMoodSubmissionAt, moodAt));
    }
}

[CollectionDefinition(Name)]
public sealed class AbstenceCollection : ICollectionFixture<AbstenceDbFixture>
{
    public const string Name = "Abstence";
}
