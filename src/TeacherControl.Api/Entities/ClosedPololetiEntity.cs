using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace TeacherControl.Api.Entities;

/// <summary>
/// Záznam o uzavření pololetí správcem. Uzavření se nepozná jen z <see cref="HistoricTitleEntity"/>,
/// protože pololetí, ve kterém nikdo nehlasoval, žádné vítěze nemá.
/// Aktuální (otevřené) pololetí je vždy to po posledním uzavřeném, na začátku 0.
/// </summary>
public class ClosedPololetiEntity
{
    // Stejné číslování jako HistoricTitleEntity: 0 = první pololetí 2026/2027.
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.None)]
    public int Pololeti { get; set; }

    public DateTime ClosedAt { get; set; } = DateTime.UtcNow;

    [MaxLength(450)]
    public string? ClosedById { get; set; }
}
