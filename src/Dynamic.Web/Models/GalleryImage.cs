namespace Dynamic.Web.Models;

/// <summary>What a gallery photo shows; used to filter the gallery page.</summary>
public enum GalleryCategory
{
    /// <summary>The training hall and its facilities.</summary>
    Hall,

    /// <summary>Tournaments, podiums and awards.</summary>
    Tournaments,

    /// <summary>Brackets, rankings and other result sheets.</summary>
    Results,
}

/// <summary>
/// A photo in the club gallery. Files live in <c>wwwroot/images/gallery/</c>.
/// </summary>
/// <param name="FileName">File name inside <c>wwwroot/images/gallery/</c>.</param>
/// <param name="Alt">Alternative text describing the photo for screen readers.</param>
/// <param name="Caption">Short caption shown under the photo.</param>
/// <param name="Category">What the photo shows.</param>
public sealed record GalleryImage(string FileName, string Alt, string Caption, GalleryCategory Category)
{
    /// <summary>Site-relative URL of the image.</summary>
    public string Url => "/images/gallery/" + FileName;
}
