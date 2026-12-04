using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Options;

namespace Dynamic.Web.Pages;

/// <summary>
/// Home page: hero, quick facts (where, when, phone), today's training, the latest
/// tournament result and a strip of gallery photos.
/// </summary>
/// <param name="content">Club content (schedule, tournaments, gallery).</param>
/// <param name="clock">Current time in Bulgaria, for "today's training".</param>
/// <param name="club">Static club details from configuration.</param>
public sealed class IndexModel(IClubContentService content, ClubClock clock, IOptions<ClubOptions> club) : PageModel
{
    /// <summary>Static club details.</summary>
    public ClubOptions Club => club.Value;

    /// <summary>Today's day of the week in Bulgaria.</summary>
    public DayOfWeek Today { get; private set; }

    /// <summary>All sessions taking place today, ordered by start time.</summary>
    public IReadOnlyList<ScheduledSession> TodaysSessions { get; private set; } = [];

    /// <summary>All training groups, for the "groups" cards.</summary>
    public IReadOnlyList<TrainingGroup> Groups { get; private set; } = [];

    /// <summary>The most recent tournament, or <see langword="null"/> if there are none.</summary>
    public Tournament? LatestTournament { get; private set; }

    /// <summary>A few photos for the gallery teaser.</summary>
    public IReadOnlyList<GalleryImage> GalleryPreview { get; private set; } = [];

    /// <summary>Loads everything the home page shows.</summary>
    public void OnGet()
    {
        Today = clock.Today;
        TodaysSessions = content.GetSessionsOn(Today);
        Groups = content.GetTrainingGroups();
        LatestTournament = content.GetTournaments().FirstOrDefault();
        GalleryPreview = content.GetGallery().Where(i => i.Category != GalleryCategory.Results).Take(4).ToList();
    }
}
