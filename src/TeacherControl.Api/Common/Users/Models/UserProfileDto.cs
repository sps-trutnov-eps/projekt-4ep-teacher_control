namespace TeacherControl.Api.Common.Users.Models;

/// <summary>Veřejný profil uživatele, který smí vidět každý přihlášený. Neobsahuje e-mail.</summary>
public class UserProfileDto
{
    public required string Id { get; set; }
    public required string DisplayName { get; set; }

    /// <summary>Učitel propojený s tímto účtem, pokud jde o učitelský účet.</summary>
    public int? TeacherId { get; set; }

    public required int FinishedBingoCount { get; set; }
    public required List<string> Roles { get; set; }
}
