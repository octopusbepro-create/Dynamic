namespace Dynamic.Web.Models;

/// <summary>
/// A tournament (or one round of a series) hosted by or involving the club.
/// </summary>
/// <param name="Id">Stable URL-friendly identifier, used by <c>/api/tournaments/{id}</c>.</param>
/// <param name="Name">Display name, e.g. "Spirit of Bulgaria 2026/2027 – II кръг".</param>
/// <param name="Date">Day the tournament was played.</param>
/// <param name="Venue">Where it was played.</param>
/// <param name="Summary">A short paragraph for the results page.</param>
/// <param name="Podium">The top finishers, ordered by place.</param>
/// <param name="Images">File names (under <c>/images/gallery/</c>) of the bracket, ranking or photos.</param>
public sealed record Tournament(
    string Id,
    string Name,
    DateOnly Date,
    string Venue,
    string Summary,
    IReadOnlyList<PodiumPlace> Podium,
    IReadOnlyList<string> Images);

/// <summary>A podium finish in a <see cref="Tournament"/>.</summary>
/// <param name="Place">Final place: 1, 2 or 3.</param>
/// <param name="Player">The player's full name.</param>
public sealed record PodiumPlace(int Place, string Player);

/// <summary>
/// A series of rounds with an overall points table, such as "Spirit of Bulgaria 2026/2027".
/// </summary>
/// <param name="Name">Display name of the series and season.</param>
/// <param name="RoundCount">How many rounds the season has in total (played or not).</param>
/// <param name="Standings">The table, ordered by rank.</param>
public sealed record SeriesStandings(string Name, int RoundCount, IReadOnlyList<StandingsEntry> Standings)
{
    /// <summary>How many rounds have at least one result in the table so far.</summary>
    public int RoundsPlayed => Standings.Count == 0 ? 0 : Standings.Max(s => s.RoundPoints.Count);
}

/// <summary>One player's line in a <see cref="SeriesStandings"/> table.</summary>
/// <param name="Rank">Position in the table; tied players share the same rank.</param>
/// <param name="Player">The player's full name.</param>
/// <param name="Town">The player's town or village, as printed on the official table.</param>
/// <param name="RoundPoints">Points per round in order; <see langword="null"/> when the player did not play that round.</param>
public sealed record StandingsEntry(int Rank, string Player, string Town, IReadOnlyList<int?> RoundPoints)
{
    /// <summary>Total points over all rounds played.</summary>
    public int Total => RoundPoints.Sum(p => p ?? 0);
}
