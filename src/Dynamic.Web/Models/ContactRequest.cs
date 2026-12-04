using System.ComponentModel.DataAnnotations;

namespace Dynamic.Web.Models;

/// <summary>
/// A message sent from the contact form to <c>POST /api/contact</c>.
/// </summary>
/// <remarks>
/// At least one of <see cref="Email"/> or <see cref="Phone"/> is required so the club can reply.
/// Error messages are in Bulgarian because they are shown directly on the form.
/// </remarks>
public sealed class ContactRequest : IValidatableObject
{
    /// <summary>The sender's name.</summary>
    [Required(ErrorMessage = "Моля, въведете име.")]
    [StringLength(100, ErrorMessage = "Името е твърде дълго.")]
    public string Name { get; set; } = string.Empty;

    /// <summary>The sender's e-mail address (optional if a phone is given).</summary>
    [EmailAddress(ErrorMessage = "Невалиден имейл адрес.")]
    [StringLength(200)]
    public string? Email { get; set; }

    /// <summary>The sender's phone number (optional if an e-mail is given).</summary>
    [Phone(ErrorMessage = "Невалиден телефонен номер.")]
    [StringLength(30)]
    public string? Phone { get; set; }

    /// <summary>What the message is about, e.g. a training group or "general".</summary>
    [StringLength(50)]
    public string? Topic { get; set; }

    /// <summary>The message text.</summary>
    [Required(ErrorMessage = "Моля, напишете съобщение.")]
    [StringLength(2000, MinimumLength = 5, ErrorMessage = "Съобщението трябва да е между 5 и 2000 символа.")]
    public string Message { get; set; } = string.Empty;

    /// <summary>
    /// Honeypot field: hidden from people, so only bots fill it in. A non-empty value
    /// means the request is silently accepted and dropped.
    /// </summary>
    public string? Website { get; set; }

    /// <inheritdoc />
    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (string.IsNullOrWhiteSpace(Email) && string.IsNullOrWhiteSpace(Phone))
        {
            yield return new ValidationResult(
                "Оставете имейл или телефон, за да можем да ви отговорим.",
                [nameof(Email), nameof(Phone)]);
        }
    }
}

/// <summary>
/// A stored contact message: the request plus when it was received.
/// </summary>
/// <param name="Id">Unique identifier assigned on receipt.</param>
/// <param name="ReceivedAt">When the message arrived (UTC).</param>
/// <param name="Name">The sender's name.</param>
/// <param name="Email">The sender's e-mail, if given.</param>
/// <param name="Phone">The sender's phone, if given.</param>
/// <param name="Topic">What the message is about, if given.</param>
/// <param name="Message">The message text.</param>
public sealed record ContactMessage(
    Guid Id,
    DateTimeOffset ReceivedAt,
    string Name,
    string? Email,
    string? Phone,
    string? Topic,
    string Message);
