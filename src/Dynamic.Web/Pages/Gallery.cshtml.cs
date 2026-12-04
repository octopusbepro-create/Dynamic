using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Dynamic.Web.Pages;

/// <summary>
/// "Галерия" (Gallery) page: all club photos, filterable by category, with a full-size viewer.
/// </summary>
/// <param name="content">Club content, used for the photo list.</param>
public sealed class GalleryModel(IClubContentService content) : PageModel
{
    /// <summary>
    /// Category filter from the query string (<c>?category=hall</c>); <see langword="null"/> shows everything.
    /// </summary>
    [BindProperty(SupportsGet = true)]
    public GalleryCategory? Category { get; set; }

    /// <summary>The photos to show after filtering.</summary>
    public IReadOnlyList<GalleryImage> Images { get; private set; } = [];

    /// <summary>Filter tabs: (category or null for "all", label).</summary>
    public static IReadOnlyList<(GalleryCategory? Category, string Label)> Filters { get; } =
    [
        (null, "Всички"),
        (GalleryCategory.Hall, "Залата"),
        (GalleryCategory.Tournaments, "Турнири"),
        (GalleryCategory.Results, "Резултати"),
    ];

    /// <summary>Loads the photos for the selected category.</summary>
    public void OnGet()
    {
        var all = content.GetGallery();
        Images = Category is null ? all : all.Where(i => i.Category == Category).ToList();
    }
}
