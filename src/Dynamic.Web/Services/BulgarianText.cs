using System.Globalization;

namespace Dynamic.Web.Services;

/// <summary>
/// Formats days and dates in Bulgarian for display, independent of the server's culture.
/// </summary>
public static class BulgarianText
{
    /// <summary>The Bulgarian culture used for all formatting.</summary>
    public static readonly CultureInfo Culture = CultureInfo.GetCultureInfo("bg-BG");

    /// <summary>Monday-first week order used in timetables (Bulgarian weeks start on Monday).</summary>
    public static readonly IReadOnlyList<DayOfWeek> WeekDays =
    [
        DayOfWeek.Monday, DayOfWeek.Tuesday, DayOfWeek.Wednesday, DayOfWeek.Thursday,
        DayOfWeek.Friday, DayOfWeek.Saturday, DayOfWeek.Sunday,
    ];

    /// <summary>Full day name with a capital first letter, e.g. "Понеделник".</summary>
    /// <param name="day">The day to name.</param>
    public static string DayName(DayOfWeek day) => Capitalize(Culture.DateTimeFormat.GetDayName(day));

    /// <summary>Short day name with a capital first letter, e.g. "Пн".</summary>
    /// <param name="day">The day to name.</param>
    public static string ShortDayName(DayOfWeek day) => Capitalize(Culture.DateTimeFormat.GetAbbreviatedDayName(day));

    /// <summary>A long date, e.g. "29 ноември 2026".</summary>
    /// <param name="date">The date to format.</param>
    public static string LongDate(DateOnly date) => date.ToString("d MMMM yyyy", Culture);

    private static string Capitalize(string text) =>
        string.IsNullOrEmpty(text) ? text : char.ToUpper(text[0], Culture) + text[1..];
}
