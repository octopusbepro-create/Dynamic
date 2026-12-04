using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Options;

namespace Dynamic.Web.Pages;

/// <summary>
/// "Контакти" (Contact) page: address, phone, opening hours, a map and the contact form.
/// </summary>
/// <remarks>
/// The form is submitted by <c>wwwroot/js/site.js</c> as JSON to <c>POST /api/contact</c>
/// (see <see cref="Endpoints.ClubApiEndpoints"/>), so this page model has no POST handler.
/// </remarks>
/// <param name="content">Club content (groups for the topic list, opening hours).</param>
/// <param name="club">Static club details from configuration.</param>
public sealed class ContactModel(IClubContentService content, IOptions<ClubOptions> club) : PageModel
{
    /// <summary>Static club details.</summary>
    public ClubOptions Club => club.Value;

    /// <summary>Choices for the form's "topic" field: (value, label).</summary>
    public IReadOnlyList<(string Value, string Label)> Topics { get; private set; } = [];

    /// <summary>The hall's opening hours.</summary>
    public IReadOnlyList<OpeningHours> OpeningHours { get; private set; } = [];

    /// <summary>Google Maps embed URL for <see cref="ClubOptions.MapQuery"/> (no API key needed).</summary>
    public string MapEmbedUrl => "https://www.google.com/maps?output=embed&q=" + Uri.EscapeDataString(Club.MapQuery);

    /// <summary>Google Maps link that opens directions in a new tab or the maps app.</summary>
    public string MapLinkUrl => "https://www.google.com/maps/search/?api=1&query=" + Uri.EscapeDataString(Club.MapQuery);

    /// <summary>
    /// Loads the topic list and opening hours. A <c>?topic=</c> query value pre-selects a topic.
    /// </summary>
    public void OnGet()
    {
        Topics =
        [
            ("general", "Общ въпрос"),
            .. content.GetTrainingGroups().Select(g => (g.Id, $"Тренировки – {g.Name}")),
            ("tournaments", "Турнири"),
        ];
        OpeningHours = content.GetOpeningHours();
    }
}
