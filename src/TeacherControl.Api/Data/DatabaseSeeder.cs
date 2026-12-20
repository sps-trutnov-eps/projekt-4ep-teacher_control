using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using TeacherControl.Api.Common.Users;
using TeacherControl.Api.Entities;

namespace TeacherControl.Api.Data;

public static class DatabaseSeeder
{
    private static readonly (string Name, float Mood, string? Quote)[] Teachers =
    [
        // nejsou všichni, jen ty co mě zrovna napadli
        ("Vladislav Sauer", 3, null),
        ("Jakub Lattenberg", 3, null),
        ("Jan Šimeček", 3, "Fetu je ve světě dost."),
        ("Jan Nymš", 3, "Pézetka."),
        ("Petr Košátko", 3, null),
        ("Pavel Bárta", 3, null),
        ("Marek Tůma", 3, null),
        ("Jakub Šenkýř", 3, "Nebudu to dělat!"),
        ("Tomáš Vaněk", 3, null),
        ("Václav Loufek", 3, null),
        ("Jaroslav Kabrhel", 3, null),
        ("Martina Pradáčová", 3, null)
    ];

    private static readonly string[] TeacherTitles =
    [
        "Učitel roku",
        "Král/královna hlášek",
        "Nejlepší vysvětlení",
        "Největší sympaťák"
    ];

    public static async Task SeedAsync(IServiceProvider services, IConfiguration configuration)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        // Výchozí učitelé (a jejich hlášky) se seedují jen do prázdné DB. Dál je spravuje správce přes
        // /api/teachers, takže seeder nesmí přejmenovaného učitele vytvořit znovu pod původním jménem.
        if (!await db.Teachers.AnyAsync())
        {
            foreach (var (name, mood, quote) in Teachers)
            {
                var teacher = new TeacherEntity { Name = name, Mood = mood };
                db.Teachers.Add(teacher);
                if (quote is not null)
                {
                    db.TeacherQuotes.Add(new TeacherQuoteEntity
                    {
                        TeacherId = teacher.Id,
                        Teacher = teacher,
                        Quote = quote
                    });
                }
            }
        }

        var existingTitles = await db.TeacherTitles
            .Select(title => title.Title)
            .ToListAsync();
        foreach (var title in TeacherTitles.Except(existingTitles))
        {
            db.TeacherTitles.Add(new TeacherTitleEntity { Title = title });
        }

        await db.SaveChangesAsync();

        var adminEmail = configuration["AdminUser:Email"];
        var adminPassword = configuration["AdminUser:Password"];
        if (string.IsNullOrWhiteSpace(adminEmail) && string.IsNullOrWhiteSpace(adminPassword))
            return;
        if (string.IsNullOrWhiteSpace(adminEmail) || string.IsNullOrWhiteSpace(adminPassword))
            throw new InvalidOperationException("Configure both AdminUser:Email and AdminUser:Password.");

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<UserEntity>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        if (!await roleManager.RoleExistsAsync(UserRoles.Admin))
        {
            var roleResult = await roleManager.CreateAsync(new IdentityRole(UserRoles.Admin));
            if (!roleResult.Succeeded)
                throw new InvalidOperationException("Could not create Admin role: " +
                                                    string.Join("; ",
                                                        roleResult.Errors.Select(error => error.Description)));
        }

        var admin = await userManager.FindByEmailAsync(adminEmail);
        if (admin is null)
        {
            admin = new UserEntity { UserName = adminEmail.Trim(), Email = adminEmail.Trim(), EmailConfirmed = true };
            var createResult = await userManager.CreateAsync(admin, adminPassword);
            if (!createResult.Succeeded)
                throw new InvalidOperationException("Could not create configured admin user: " +
                                                    string.Join("; ",
                                                        createResult.Errors.Select(error => error.Description)));
        }

        if (!await userManager.IsInRoleAsync(admin, UserRoles.Admin))
        {
            var addRoleResult = await userManager.AddToRoleAsync(admin, UserRoles.Admin);
            if (!addRoleResult.Succeeded)
                throw new InvalidOperationException("Could not assign Admin role: " +
                                                    string.Join("; ",
                                                        addRoleResult.Errors.Select(error => error.Description)));
        }
    }
}
