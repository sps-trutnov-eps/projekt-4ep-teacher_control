namespace TeacherControl.Api.Features.Pololeti.Models;

/// <summary>
/// Učitel v žebříčku kategorie. Při shodě hlasů mají učitelé stejné Rank a další pořadí se
/// přeskočí (1, 1, 3); se stejným počtem hlasů jsou seřazení podle jména.
/// </summary>
public record RankingEntryDto(int TeacherId, string Name, string? PhotoUrl, int Votes, int Rank);
