using System.ComponentModel.DataAnnotations;
using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Options;

namespace Dynamic.Web.Endpoints;

/// <summary>
/// Minimal API endpoints under <c>/api</c>. They expose the same data the pages show,
/// for the contact form's JavaScript and for any future app or integration.
/// </summary>
public static class ClubApiEndpoints
{
    /// <summary>Name of the rate-limiting policy applied to <c>POST /api/contact</c>.</summary>
    public const string ContactRateLimitPolicy = "contact";

    /// <summary>Registers every <c>/api</c> endpoint on <paramref name="app"/>.</summary>
    /// <param name="app">The application's endpoint route builder.</param>
    /// <returns>The same <paramref name="app"/>, for chaining.</returns>
    public static IEndpointRouteBuilder MapClubApi(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api").WithTags("Club");

        api.MapGet("/club", GetClub)
            .WithName("GetClub")
            .WithSummary("Club name, address and contact details.");

        api.MapGet("/training", GetTraining)
            .WithName("GetTraining")
            .WithSummary("All training groups with their weekly sessions, plus the hall's opening hours.");

        api.MapGet("/training/today", GetTodaysTraining)
            .WithName("GetTodaysTraining")
            .WithSummary("Sessions taking place today (Bulgarian time).");

        api.MapGet("/tournaments", GetTournaments)
            .WithName("GetTournaments")
            .WithSummary("All tournaments, newest first.");

        api.MapGet("/tournaments/{id}", GetTournament)
            .WithName("GetTournament")
            .WithSummary("A single tournament by id.");

        api.MapGet("/standings", GetStandings)
            .WithName("GetStandings")
            .WithSummary("The current season table of the series the club plays in.");

        api.MapGet("/gallery", GetGallery)
            .WithName("GetGallery")
            .WithSummary("Gallery photos, optionally filtered by category (hall, tournaments, results).");

        api.MapPost("/contact", PostContact)
            .WithName("PostContact")
            .WithSummary("Sends a message from the contact form.")
            .RequireRateLimiting(ContactRateLimitPolicy);

        // Planned: GET /api/contact for club staff, once ASP.NET Core Identity is added:
        // api.MapGet("/contact", ...).RequireAuthorization("ClubStaff");

        return app;
    }

    /// <summary>Returns the club's static details from configuration.</summary>
    private static Ok<ClubOptions> GetClub(IOptions<ClubOptions> club) => TypedResults.Ok(club.Value);

    /// <summary>Returns all training groups and the opening hours.</summary>
    private static Ok<TrainingResponse> GetTraining(IClubContentService content) =>
        TypedResults.Ok(new TrainingResponse(content.GetTrainingGroups(), content.GetOpeningHours()));

    /// <summary>Returns the sessions for the current day in Bulgaria.</summary>
    private static Ok<TodayResponse> GetTodaysTraining(IClubContentService content, ClubClock clock)
    {
        var today = clock.Today;
        return TypedResults.Ok(new TodayResponse(today, content.GetSessionsOn(today)));
    }

    /// <summary>Returns all tournaments.</summary>
    private static Ok<IReadOnlyList<Tournament>> GetTournaments(IClubContentService content) =>
        TypedResults.Ok(content.GetTournaments());

    /// <summary>Returns one tournament, or 404 if the id is unknown.</summary>
    private static Results<Ok<Tournament>, NotFound> GetTournament(string id, IClubContentService content) =>
        content.FindTournament(id) is { } tournament ? TypedResults.Ok(tournament) : TypedResults.NotFound();

    /// <summary>Returns the current series standings.</summary>
    private static Ok<SeriesStandings> GetStandings(IClubContentService content) =>
        TypedResults.Ok(content.GetCurrentStandings());

    /// <summary>
    /// Returns the gallery, filtered by <paramref name="category"/> when given. The category is
    /// taken as a string and parsed case-insensitively, so <c>?category=hall</c> works as well as
    /// <c>?category=Hall</c> (minimal APIs bind enums case-sensitively).
    /// </summary>
    private static Results<Ok<IReadOnlyList<GalleryImage>>, ValidationProblem> GetGallery(IClubContentService content, string? category)
    {
        var images = content.GetGallery();
        if (string.IsNullOrWhiteSpace(category))
        {
            return TypedResults.Ok(images);
        }

        if (!Enum.TryParse<GalleryCategory>(category, ignoreCase: true, out var parsed) || !Enum.IsDefined(parsed))
        {
            return TypedResults.ValidationProblem(new Dictionary<string, string[]>
            {
                ["category"] = [$"Unknown category. Use one of: {string.Join(", ", Enum.GetNames<GalleryCategory>()).ToLowerInvariant()}."],
            });
        }

        IReadOnlyList<GalleryImage> filtered = images.Where(i => i.Category == parsed).ToList();
        return TypedResults.Ok(filtered);
    }

    /// <summary>
    /// Validates and stores a contact message. Returns 202 Accepted on success and
    /// 400 with per-field errors (keyed by camelCase property name) when invalid.
    /// </summary>
    private static async Task<Results<Accepted<ContactAccepted>, ValidationProblem>> PostContact(
        ContactRequest request,
        IContactMessageStore store,
        CancellationToken cancellationToken)
    {
        // Bots fill the hidden "website" field. Pretend success so they don't retry.
        if (!string.IsNullOrWhiteSpace(request.Website))
        {
            return TypedResults.Accepted((string?)null, new ContactAccepted(Guid.Empty));
        }

        var errors = Validate(request);
        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors, title: "Моля, коригирайте полетата, отбелязани в червено.");
        }

        var message = await store.AddAsync(request, cancellationToken);
        return TypedResults.Accepted((string?)null, new ContactAccepted(message.Id));
    }

    /// <summary>
    /// Runs the data-annotation and <see cref="IValidatableObject"/> rules on <paramref name="request"/>.
    /// </summary>
    /// <returns>Error messages keyed by camelCase field name; empty when the request is valid.</returns>
    private static Dictionary<string, string[]> Validate(ContactRequest request)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(request, new ValidationContext(request), results, validateAllProperties: true);

        return results
            .SelectMany(r => (r.MemberNames.Any() ? r.MemberNames : new[] { string.Empty }).Select(m => (Member: m, r.ErrorMessage)))
            .GroupBy(e => System.Text.Json.JsonNamingPolicy.CamelCase.ConvertName(e.Member))
            .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage ?? "Невалидна стойност.").ToArray());
    }

    /// <summary>Response body of <c>GET /api/training</c>.</summary>
    /// <param name="Groups">All training groups.</param>
    /// <param name="OpeningHours">The hall's opening hours.</param>
    public sealed record TrainingResponse(IReadOnlyList<TrainingGroup> Groups, IReadOnlyList<OpeningHours> OpeningHours);

    /// <summary>Response body of <c>GET /api/training/today</c>.</summary>
    /// <param name="Day">Today's day of the week in Bulgaria.</param>
    /// <param name="Sessions">Today's sessions, ordered by start time.</param>
    public sealed record TodayResponse(DayOfWeek Day, IReadOnlyList<ScheduledSession> Sessions);

    /// <summary>Response body of a successful <c>POST /api/contact</c>.</summary>
    /// <param name="Id">The stored message's id (empty for discarded spam).</param>
    public sealed record ContactAccepted(Guid Id);
}
