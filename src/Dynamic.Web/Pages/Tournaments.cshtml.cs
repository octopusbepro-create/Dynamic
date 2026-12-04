using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Dynamic.Web.Pages;

/// <summary>
/// "Турнири" (Tournaments) page: results of tournaments held at the club and the
/// current season table of the series it takes part in.
/// </summary>
/// <param name="content">Club content (tournaments, standings, gallery).</param>
public sealed class TournamentsModel(IClubContentService content) : PageModel
{
    /// <summary>All tournaments, newest first.</summary>
    public IReadOnlyList<Tournament> Tournaments { get; private set; } = [];

    /// <summary>The current season table.</summary>
    public SeriesStandings Standings { get; private set; } = new(string.Empty, 0, []);

    /// <summary>Gallery entries by file name, to caption a tournament's images.</summary>
    public IReadOnlyDictionary<string, GalleryImage> ImagesByFile { get; private set; } = new Dictionary<string, GalleryImage>();

    /// <summary>Loads tournaments, standings and image captions.</summary>
    public void OnGet()
    {
        Tournaments = content.GetTournaments();
        Standings = content.GetCurrentStandings();
        ImagesByFile = content.GetGallery().ToDictionary(i => i.FileName, StringComparer.OrdinalIgnoreCase);
    }
}
