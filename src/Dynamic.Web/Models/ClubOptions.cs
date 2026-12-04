using System.ComponentModel.DataAnnotations;

namespace Dynamic.Web.Models;

/// <summary>
/// Static facts about the club (name, address, contact details), bound from the
/// <c>Club</c> section of <c>appsettings.json</c>.
/// </summary>
/// <remarks>
/// These values change rarely and are edited by hand, so they live in configuration
/// rather than in the (future) database. Values marked "TODO" in appsettings.json are
/// placeholders that still need to be confirmed with the client.
/// </remarks>
public sealed class ClubOptions
{
    /// <summary>The configuration section this class is bound from.</summary>
    public const string SectionName = "Club";

    /// <summary>Full official name, e.g. <c>СКТМ "Динамик"</c>.</summary>
    [Required]
    public string Name { get; init; } = string.Empty;

    /// <summary>Short brand name used in the header and page titles, e.g. <c>Динамик</c>.</summary>
    [Required]
    public string ShortName { get; init; } = string.Empty;

    /// <summary>One-line description shown under the name (the club's sport).</summary>
    [Required]
    public string Tagline { get; init; } = string.Empty;

    /// <summary>City the club is based in.</summary>
    [Required]
    public string City { get; init; } = string.Empty;

    /// <summary>Street address or building of the training hall.</summary>
    [Required]
    public string Address { get; init; } = string.Empty;

    /// <summary>Extra directions inside the building, e.g. the floor.</summary>
    public string? AddressNote { get; init; }

    /// <summary>Contact phone in international format. Empty hides the phone everywhere.</summary>
    public string? Phone { get; init; }

    /// <summary>Contact e-mail. Empty hides the e-mail everywhere.</summary>
    public string? Email { get; init; }

    /// <summary>Link to the club's Facebook page. Empty hides the link.</summary>
    public string? FacebookUrl { get; init; }

    /// <summary>Search text passed to the embedded Google map on the contact page.</summary>
    [Required]
    public string MapQuery { get; init; } = string.Empty;

    /// <summary>
    /// When <see langword="true"/>, a banner tells visitors that contact details and
    /// training times are still sample data. Turn off once the client confirms them.
    /// </summary>
    public bool ShowPrototypeNotice { get; init; }

    /// <summary>The phone number with spaces removed, for use in <c>tel:</c> links.</summary>
    public string? PhoneHref => string.IsNullOrWhiteSpace(Phone) ? null : "tel:" + Phone.Replace(" ", string.Empty);

    /// <summary>The full address on one line: address, note and city.</summary>
    public string FullAddress => string.Join(", ", new[] { Address, AddressNote, City }.Where(s => !string.IsNullOrWhiteSpace(s)));
}
