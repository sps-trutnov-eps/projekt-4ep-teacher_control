namespace TeacherControl.Api.Common.Users;

/// <summary>
///     Názvy rolí. Na backendu používejte <see cref="Admin"/> v <c>[Authorize(Roles = UserRoles.Admin)]</c>.
///     Frontend (<c>shared/auth/types.ts</c>) čeká role malými písmeny: <c>student</c>, <c>teacher</c>, <c>admin</c>,
///     proto je do odpovědí převádějte přes <see cref="ToApiRoles"/>.
/// </summary>
public static class UserRoles
{
    /// <summary>Identity role v DB (seeduje ji DatabaseSeeder).</summary>
    public const string Admin = "Admin";

    /// <summary>Role, jak je vrací API.</summary>
    public const string ApiAdmin = "admin";

    public const string ApiTeacher = "teacher";
    public const string ApiStudent = "student";

    /// <summary>
    ///     Převede Identity role na role pro API: malými písmeny, <c>teacher</c> pro účet propojený s učitelem
    ///     a <c>student</c> pro každého, kdo není učitel ani admin.
    /// </summary>
    public static List<string> ToApiRoles(IEnumerable<string> identityRoles, int? teacherId)
    {
        var roles = identityRoles.Select(role => role.ToLowerInvariant()).ToList();
        if (teacherId is not null && !roles.Contains(ApiTeacher))
        {
            roles.Add(ApiTeacher);
        }

        if (!roles.Contains(ApiAdmin) && !roles.Contains(ApiTeacher) && !roles.Contains(ApiStudent))
        {
            roles.Add(ApiStudent);
        }

        return roles.Distinct().ToList();
    }
}
