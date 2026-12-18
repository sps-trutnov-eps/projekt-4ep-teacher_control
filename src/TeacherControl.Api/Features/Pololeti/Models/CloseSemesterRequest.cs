namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Číslo pololetí, které má správce v úmyslu uzavřít. Explicitní číslo brání tomu, aby
/// opakovaný požadavek omylem uzavřel i následující pololetí.
/// </summary>
public record CloseSemesterRequest(int Pololeti);
