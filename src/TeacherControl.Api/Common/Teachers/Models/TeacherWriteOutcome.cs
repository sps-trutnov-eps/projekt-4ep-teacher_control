namespace TeacherControl.Api.Common.Teachers.Models;

public enum TeacherWriteOutcome
{
    Success,
    NotFound,

    /// <summary>Jiný učitel (i skrytý) už má stejné jméno.</summary>
    DuplicateName
}

public record TeacherWriteResult(TeacherWriteOutcome Outcome, TeacherDto? Teacher = null);
