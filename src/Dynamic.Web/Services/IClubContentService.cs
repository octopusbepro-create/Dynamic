using Dynamic.Web.Models;

namespace Dynamic.Web.Services;

/// <summary>
/// Read access to the club's editable content: training schedule, opening hours,
/// tournaments, standings and the photo gallery.
/// </summary>
/// <remarks>
/// Pages and API endpoints depend only on this interface. The prototype uses
/// <see cref="InMemoryClubContentService"/>; when the database is added, register a
/// database-backed implementation in <c>Program.cs</c> and nothing else has to change.
/// </remarks>
public interface IClubContentService
{
    /// <summary>All training groups with their weekly sessions.</summary>
    IReadOnlyList<TrainingGroup> GetTrainingGroups();

    /// <summary>Every session of every group that takes place on <paramref name="day"/>, ordered by start time.</summary>
    /// <param name="day">The day of the week to list.</param>
    IReadOnlyList<ScheduledSession> GetSessionsOn(DayOfWeek day);

    /// <summary>The training hall's opening hours, one line per day range.</summary>
    IReadOnlyList<OpeningHours> GetOpeningHours();

    /// <summary>All tournaments, newest first.</summary>
    IReadOnlyList<Tournament> GetTournaments();

    /// <summary>Finds a tournament by its identifier.</summary>
    /// <param name="id">The tournament's <see cref="Tournament.Id"/> (case-insensitive).</param>
    /// <returns>The tournament, or <see langword="null"/> if there is none with that id.</returns>
    Tournament? FindTournament(string id);

    /// <summary>The current season table of the series the club takes part in.</summary>
    SeriesStandings GetCurrentStandings();

    /// <summary>The photo gallery, in display order.</summary>
    IReadOnlyList<GalleryImage> GetGallery();
}
