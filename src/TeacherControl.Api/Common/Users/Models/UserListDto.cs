namespace TeacherControl.Api.Common.Users.Models;

public class UserListDto
{
    public required int PageSize { get; set; }
    public required int PageNumber { get; set; }
    public required int TotalCount { get; set; }
    public required List<UserAdminDto> Users { get; set; }
}
