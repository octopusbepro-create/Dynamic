namespace Dynamic.Web.Models;

/// <summary>
/// A training group, such as children or adults, with its weekly sessions.
/// </summary>
/// <param name="Id">Stable URL-friendly identifier, e.g. <c>kids</c>.</param>
/// <param name="Name">Display name of the group.</param>
/// <param name="Audience">Who the group is for, e.g. an age range or level.</param>
/// <param name="Description">A short paragraph about what the group works on.</param>
/// <param name="Slots">The group's recurring weekly sessions.</param>
public sealed record TrainingGroup(
    string Id,
    string Name,
    string Audience,
    string Description,
    IReadOnlyList<TrainingSlot> Slots);

/// <summary>
/// One recurring weekly session of a <see cref="TrainingGroup"/>.
/// </summary>
/// <param name="Day">Day of the week the session takes place.</param>
/// <param name="Start">Local (Europe/Sofia) start time.</param>
/// <param name="End">Local (Europe/Sofia) end time.</param>
public sealed record TrainingSlot(DayOfWeek Day, TimeOnly Start, TimeOnly End)
{
    /// <summary>The time range formatted for display, e.g. <c>17:00 – 18:30</c>.</summary>
    public string TimeRange => $"{Start:HH\\:mm} – {End:HH\\:mm}";
}

/// <summary>
/// A <see cref="TrainingSlot"/> together with the group it belongs to. Used when
/// listing sessions by day across all groups (the weekly timetable).
/// </summary>
/// <param name="GroupId">Identifier of the owning group.</param>
/// <param name="GroupName">Display name of the owning group.</param>
/// <param name="Slot">The session itself.</param>
public sealed record ScheduledSession(string GroupId, string GroupName, TrainingSlot Slot);

/// <summary>
/// One line of the hall's opening hours, e.g. "Понеделник – Петък: 16:00 – 21:30".
/// </summary>
/// <param name="Days">The day or range of days, as display text.</param>
/// <param name="Hours">The hours, as display text (may be "По уговорка" / by appointment).</param>
public sealed record OpeningHours(string Days, string Hours);
