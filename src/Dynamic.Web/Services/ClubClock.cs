namespace Dynamic.Web.Services;

/// <summary>
/// Gives the current date and time in the club's time zone (Europe/Sofia), so "today's
/// training" is correct no matter where the server runs.
/// </summary>
/// <param name="timeProvider">The underlying clock; injectable for tests.</param>
public sealed class ClubClock(TimeProvider timeProvider)
{
    /// <summary>IANA id of the club's time zone. .NET resolves it on Windows too.</summary>
    public const string TimeZoneId = "Europe/Sofia";

    private static readonly TimeZoneInfo ClubTimeZone = TimeZoneInfo.FindSystemTimeZoneById(TimeZoneId);

    /// <summary>The current local date and time in Bulgaria.</summary>
    public DateTimeOffset Now => TimeZoneInfo.ConvertTime(timeProvider.GetUtcNow(), ClubTimeZone);

    /// <summary>The current day of the week in Bulgaria.</summary>
    public DayOfWeek Today => Now.DayOfWeek;
}
