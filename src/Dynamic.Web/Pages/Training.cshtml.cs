using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Dynamic.Web.Pages;

/// <summary>
/// "Тренировки" (Training) page: the training groups, a Monday-to-Sunday timetable,
/// the hall's opening hours and practical information for newcomers.
/// </summary>
/// <param name="content">Club content (groups, sessions, opening hours).</param>
/// <param name="clock">Current time in Bulgaria, to highlight today in the timetable.</param>
public sealed class TrainingModel(IClubContentService content, ClubClock clock) : PageModel
{
    /// <summary>All training groups.</summary>
    public IReadOnlyList<TrainingGroup> Groups { get; private set; } = [];

    /// <summary>Sessions for each day of the week, Monday first. Days without training have an empty list.</summary>
    public IReadOnlyList<(DayOfWeek Day, IReadOnlyList<ScheduledSession> Sessions)> Week { get; private set; } = [];

    /// <summary>The hall's opening hours.</summary>
    public IReadOnlyList<OpeningHours> OpeningHours { get; private set; } = [];

    /// <summary>Today's day of the week in Bulgaria.</summary>
    public DayOfWeek Today { get; private set; }

    /// <summary>Loads the groups, timetable and opening hours.</summary>
    public void OnGet()
    {
        Groups = content.GetTrainingGroups();
        Week = BulgarianText.WeekDays.Select(d => (d, content.GetSessionsOn(d))).ToList();
        OpeningHours = content.GetOpeningHours();
        Today = clock.Today;
    }
}
