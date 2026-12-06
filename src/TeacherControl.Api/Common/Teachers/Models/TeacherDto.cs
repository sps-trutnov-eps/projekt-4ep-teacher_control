namespace TeacherControl.Api.Common.Teachers.Models;

public class TeacherDto
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string? PhotoUrl { get; set; }
    public string? LoginName { get; set; }
    public string Description { get; set; }
    public float Mood  { get; set; }
}
