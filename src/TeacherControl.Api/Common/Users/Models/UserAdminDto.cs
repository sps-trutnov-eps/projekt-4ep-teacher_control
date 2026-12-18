namespace TeacherControl.Api.Common.Users.Models;

/// <summary>Údaje o uživateli pro administraci (včetně e-mailu). Jen pro roli Admin.</summary>
public class UserAdminDto
{
    public required string Id { get; set; }
    public required string DisplayName { get; set; }
    public string? Email { get; set; }
    public required bool EmailConfirmed { get; set; }
    public int? TeacherId { get; set; }
    public required int FinishedBingoCount { get; set; }
    public required List<string> Roles { get; set; }
}
