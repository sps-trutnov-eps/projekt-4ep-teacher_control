using TeacherControl.Api.Entities;

namespace TeacherControl.Api.Common.Teachers;

public static class TeacherQueryExtensions
{
    /// <summary>
    ///     Jen učitelé, které správce neskryl (<see cref="TeacherEntity.IsHidden"/>). Používejte ve všech běžných
    ///     výpisech, detailech i zápisech (recenze, hlasy, hlášky…), aby se skrytý učitel choval jako neexistující.
    /// </summary>
    public static IQueryable<TeacherEntity> Visible(this IQueryable<TeacherEntity> query)
    {
        return query.Where(teacher => !teacher.IsHidden);
    }
}
