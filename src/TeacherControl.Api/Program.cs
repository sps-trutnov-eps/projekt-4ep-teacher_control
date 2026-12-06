using System.Reflection;

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Common.Teachers.Services;
using TeacherControl.Api.Common.Users.Services;
using TeacherControl.Api.Data;
using TeacherControl.Api.Entities;
using TeacherControl.Api.Features.Abstence.Services;
using TeacherControl.Api.Features.Login.Models;
using TeacherControl.Api.Features.Login.Services;
using TeacherControl.Api.Features.Pololeti.Services;
using TeacherControl.Api.Features.Rating.Services;
using TeacherControl.Api.Features.Reviews.Services;
using TeacherControl.Api.Features.TeacherBingo.Services;
using TeacherControl.Api.Features.Versioning.Services;

namespace TeacherControl.Api;

public class Program
{
    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        builder.Services.AddControllers();
        builder.Services.AddOpenApi();
        builder.Services.AddCors(options =>
        {
            options.AddDefaultPolicy(policy =>
            {
                policy.WithOrigins("http://localhost:5173", "https://localhost:5173", "http://127.0.0.1:5173",
                        "https://127.0.0.1:5173")
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials();
            });
        });
        builder.Services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")
                              ?? throw new InvalidOperationException(
                                  "Configure ConnectionStrings:DefaultConnection.")));
        builder.Services.AddIdentity<UserEntity, IdentityRole>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = true;
                options.Password.RequireNonAlphanumeric = true;
                options.SignIn.RequireConfirmedEmail = true;
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();
        builder.Services.AddMemoryCache();
        builder.Services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Events.OnRedirectToLogin = context =>
            {
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            };
            options.Events.OnRedirectToAccessDenied = context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return Task.CompletedTask;
            };
        });
        builder.Services.AddAuthorization();

        builder.Services.AddHttpClient("github", c =>
        {
            c.BaseAddress = new Uri("https://api.github.com/");
            c.DefaultRequestHeaders.UserAgent.ParseAdd("TeacherControl-Api");
            c.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
        });

        // takhle si registrujte service soubory pro DependencyInjection
        builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection(EmailOptions.SectionName));
        builder.Services.AddScoped<IEmailService, SmtpEmailService>();
        builder.Services.AddScoped<LoginService>();
        builder.Services.AddScoped<AbstenceService>();
        builder.Services.AddScoped<TeacherBingoService>();
        builder.Services.AddScoped<IDailyBingoWinnerService, DailyBingoWinnerService>();
        builder.Services.AddScoped<RatingService>();
        builder.Services.AddScoped<ReviewsService>();
        builder.Services.AddScoped<VersionService>();
        builder.Services.AddScoped<PololetiService>();
        builder.Services.AddScoped<TeacherService>();
        builder.Services.AddScoped<UserService>();

        var app = builder.Build();
        var isOpenApiGeneration = Assembly.GetEntryAssembly()?.GetName().Name == "GetDocument.Insider";

        if (!isOpenApiGeneration)
        {
            await using var scope = app.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var pendingMigrations = (await db.Database.GetPendingMigrationsAsync()).ToArray();
            if (pendingMigrations.Length > 0)
            {
                await db.Database.MigrateAsync();
            }

            await DatabaseSeeder.SeedAsync(app.Services, app.Configuration);
        }

        app.MapOpenApi();
        if (app.Environment.IsDevelopment())
        {
            if (!isOpenApiGeneration)
            {
                await DevelopmentAuthentication.SeedAsync(app.Services, app.Configuration);
            }
        }

        app.UseHttpsRedirection();

        app.UseRouting();

        app.UseCors();

        app.UseAuthentication();
        app.UseAuthorization();

        app.MapControllers();
        app.MapControllerRoute(
            name: "default",
            pattern: "{controller=Home}/{action=Index}/{id?}");

        await app.RunAsync();
    }
}
