using System.ComponentModel.DataAnnotations;

namespace TeacherControl.Api.Common.Teachers.Models;

/// <summary>Tělo pro přidání (<c>POST /api/teachers</c>) i úpravu (<c>PUT /api/teachers/{id}</c>) učitele správcem.</summary>
public class SaveTeacherRequest
{
    [Required]
    [StringLength(100, MinimumLength = 1)]
    public required string Name { get; set; }

    [StringLength(100)] public string? PhotoUrl { get; set; }

    [StringLength(25)] public string? LoginName { get; set; }

    [StringLength(2000)] public string? Description { get; set; }
}
