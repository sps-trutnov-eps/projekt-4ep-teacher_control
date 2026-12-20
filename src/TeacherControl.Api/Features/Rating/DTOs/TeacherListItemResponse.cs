using System.ComponentModel.DataAnnotations;

namespace TeacherControl.Api.Features.Rating.Models;

/// <summary>Položka seznamu učitelů.</summary>
public class TeacherListItemResponse
{
    public required int Id { get; set; }

    public required string FullName { get; set; }

    /// <summary>Adresa fotky, prázdný řetězec pokud ji učitel nemá.</summary>
    public required string ImageUrl { get; set; }

    /// <summary>Průměr recenzí zaokrouhlený na celé číslo a omezený na 1 až 5, 0 pokud učitel nemá žádnou recenzi.</summary>
    [Range(0, 5)]
    public required int Review { get; set; }
}
