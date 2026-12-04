using Dynamic.Web.Models;

namespace Dynamic.Web.Services;

/// <summary>
/// Prototype implementation of <see cref="IClubContentService"/> that serves hard-coded data.
/// </summary>
/// <remarks>
/// <para>
/// Tournament results and standings are copied from the club's published sheets for
/// "Spirit of Bulgaria 2026/2027", round II (29.11.2026, СКТМ "Динамик", Petrich).
/// </para>
/// <para>
/// <b>The training groups, times and opening hours are SAMPLE DATA</b> and must be
/// confirmed with the client before launch. Replace this class with a database-backed
/// service once the database exists.
/// </para>
/// </remarks>
public sealed class InMemoryClubContentService : IClubContentService
{
    // TODO(client): confirm groups, age ranges and times. These are placeholders for the prototype.
    private static readonly IReadOnlyList<TrainingGroup> TrainingGroups =
    [
        new("kids", "Деца", "7 – 12 години",
            "Първи стъпки в тениса на маса: хватка, основни удари, координация и много игра. Подходящо за начинаещи.",
            [
                new(DayOfWeek.Monday, new(17, 0), new(18, 30)),
                new(DayOfWeek.Wednesday, new(17, 0), new(18, 30)),
                new(DayOfWeek.Friday, new(17, 0), new(18, 30)),
            ]),
        new("juniors", "Юноши", "13 – 18 години",
            "Техника, тактика и физическа подготовка за участие в турнири и държавни първенства.",
            [
                new(DayOfWeek.Tuesday, new(17, 30), new(19, 0)),
                new(DayOfWeek.Thursday, new(17, 30), new(19, 0)),
                new(DayOfWeek.Saturday, new(10, 0), new(12, 0)),
            ]),
        new("adults", "Възрастни", "18+ / любители и състезатели",
            "Тренировки и игра за любители и ветерани. Подготовка за турнирите от веригата Spirit of Bulgaria.",
            [
                new(DayOfWeek.Monday, new(19, 30), new(21, 0)),
                new(DayOfWeek.Wednesday, new(19, 30), new(21, 0)),
                new(DayOfWeek.Friday, new(19, 30), new(21, 0)),
            ]),
        new("individual", "Индивидуални", "Всички възрасти",
            "Тренировка един към един с треньор. Денят и часът се уговарят предварително.",
            [
                new(DayOfWeek.Tuesday, new(19, 30), new(21, 0)),
                new(DayOfWeek.Thursday, new(19, 30), new(21, 0)),
            ]),
    ];

    // TODO(client): confirm the hall's opening hours.
    private static readonly IReadOnlyList<OpeningHours> Hours =
    [
        new("Понеделник – Петък", "16:30 – 21:30"),
        new("Събота", "10:00 – 13:00"),
        new("Неделя", "Турнири и по уговорка"),
    ];

    private static readonly IReadOnlyList<Tournament> Tournaments =
    [
        new("spirit-of-bulgaria-2026-27-r2",
            "Spirit of Bulgaria 2026/2027 – II кръг",
            new DateOnly(2026, 11, 29),
            "СКТМ \"Динамик\", ГУМ – 4 етаж, Петрич",
            "Вторият кръг от националния турнир по тенис на маса Spirit of Bulgaria се проведе в нашата зала. " +
            "Състезатели от Петрич, Сандански, Разлог, Перник и региона се срещнаха в групова фаза и елиминации за местата от 1 до 8.",
            [
                new(1, "Никола Проданов"),
                new(2, "Георги Маринков"),
                new(3, "Венелин Петров"),
            ],
            ["bracket-spirit-r2.jpg", "ranking-spirit-2627.jpg", "podium-spirit-r2.jpg"]),
    ];

    // Top 10 of the official table after round II. Ties share a rank, as on the original sheet.
    private static readonly SeriesStandings Standings = new(
        "Spirit of Bulgaria 2026/2027",
        RoundCount: 7,
        [
            new(1, "Георги Маринков", "с. Първомай", [248, 248]),
            new(2, "Александър Бакалов", "с. Дамяница", [240, 216]),
            new(3, "Антонио Бараков", "с. Първомай", [208, 224]),
            new(4, "Любо Кисов", "гр. Сандански", [200, 200]),
            new(5, "Георги Георгиев", "гр. Петрич", [192, 184]),
            new(5, "Димитър Георгиев", "гр. Петрич", [144, 232]),
            new(7, "Симеон Кисов", "гр. Сандански", [152, 192]),
            new(8, "Антонио Стоянов", "гр. Разлог", [286, null]),
            new(8, "Никола Проданов", "гр. Петрич", [null, 286]),
            new(10, "Венелин Петров", "гр. Перник", [null, 240]),
        ]);

    private static readonly IReadOnlyList<GalleryImage> Gallery =
    [
        new("hall-tables.jpg", "Тренировъчната зала с маси за тенис на маса и ограждения", "Нашата зала", GalleryCategory.Hall),
        new("hall-lounge.jpg", "Кът за почивка с масички и столове пред игралните маси", "Кът за почивка", GalleryCategory.Hall),
        new("award-stage.jpg", "Подиум за награждаване с логото на клуба на стената", "Подиумът за награждаване", GalleryCategory.Hall),
        new("tournament-group.jpg", "Групова снимка на състезателите след турнира", "Участниците в II кръг", GalleryCategory.Tournaments),
        new("podium-spirit-r2.jpg", "Тримата призьори на подиума с медали", "Призьорите – Spirit of Bulgaria, II кръг", GalleryCategory.Tournaments),
        new("podium-youth.jpg", "Млад победител на първо място на подиума", "Награждаване на подиума", GalleryCategory.Tournaments),
        new("medals-closeup.jpg", "Медали за първо, второ и трето място с трикольорни ленти", "Медалите", GalleryCategory.Tournaments),
        new("medals-table.jpg", "Масичка с медали пред банер на Spirit of Bulgaria", "Наградите преди церемонията", GalleryCategory.Tournaments),
        new("tournament-poster.jpg", "Плакат на националния турнир по тенис на маса на 29 ноември в Петрич", "Плакатът на турнира", GalleryCategory.Tournaments),
        new("bracket-spirit-r2.jpg", "Схема на елиминациите за места от 1 до 8", "Схема на елиминациите", GalleryCategory.Results),
        new("ranking-spirit-2627.jpg", "Таблица с класирането след втория кръг", "Класиране след II кръг", GalleryCategory.Results),
    ];

    /// <inheritdoc />
    public IReadOnlyList<TrainingGroup> GetTrainingGroups() => TrainingGroups;

    /// <inheritdoc />
    public IReadOnlyList<ScheduledSession> GetSessionsOn(DayOfWeek day) =>
        TrainingGroups
            .SelectMany(g => g.Slots.Select(s => new ScheduledSession(g.Id, g.Name, s)))
            .Where(s => s.Slot.Day == day)
            .OrderBy(s => s.Slot.Start)
            .ToList();

    /// <inheritdoc />
    public IReadOnlyList<OpeningHours> GetOpeningHours() => Hours;

    /// <inheritdoc />
    public IReadOnlyList<Tournament> GetTournaments() => Tournaments.OrderByDescending(t => t.Date).ToList();

    /// <inheritdoc />
    public Tournament? FindTournament(string id) =>
        Tournaments.FirstOrDefault(t => string.Equals(t.Id, id, StringComparison.OrdinalIgnoreCase));

    /// <inheritdoc />
    public SeriesStandings GetCurrentStandings() => Standings;

    /// <inheritdoc />
    public IReadOnlyList<GalleryImage> GetGallery() => Gallery;
}
