namespace TeacherControl.Api.Common.Teachers.Models;

/// <summary>Tělo pro <c>PUT /api/teachers/{id}/visibility</c>: <c>true</c> učitele skryje, <c>false</c> ho zase zobrazí.</summary>
public class SetTeacherVisibilityRequest
{
    public required bool IsHidden { get; set; }
}
