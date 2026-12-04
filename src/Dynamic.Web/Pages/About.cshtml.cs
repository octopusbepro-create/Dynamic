using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Options;

namespace Dynamic.Web.Pages;

/// <summary>
/// "За клуба" (About) page: who the club is, what it offers and photos of the hall.
/// </summary>
/// <param name="content">Club content, used for the hall photos.</param>
/// <param name="club">Static club details from configuration.</param>
public sealed class AboutModel(IClubContentService content, IOptions<ClubOptions> club) : PageModel
{
    /// <summary>Static club details.</summary>
    public ClubOptions Club => club.Value;

    /// <summary>Gallery photos of the hall itself.</summary>
    public IReadOnlyList<GalleryImage> HallPhotos { get; private set; } = [];

    /// <summary>Loads the hall photos.</summary>
    public void OnGet() =>
        HallPhotos = content.GetGallery().Where(i => i.Category == GalleryCategory.Hall).ToList();
}
