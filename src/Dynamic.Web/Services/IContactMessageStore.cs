using Dynamic.Web.Models;

namespace Dynamic.Web.Services;

/// <summary>
/// Stores messages sent through the contact form.
/// </summary>
/// <remarks>
/// The prototype keeps messages in memory (<see cref="InMemoryContactMessageStore"/>), so they
/// are lost on restart. Planned: persist to the database and/or forward by e-mail, and let
/// signed-in club staff (ASP.NET Core Identity) read them.
/// </remarks>
public interface IContactMessageStore
{
    /// <summary>Saves a new message and returns the stored copy.</summary>
    /// <param name="request">The validated form data.</param>
    /// <param name="cancellationToken">Cancels the save.</param>
    Task<ContactMessage> AddAsync(ContactRequest request, CancellationToken cancellationToken = default);

    /// <summary>All stored messages, newest first.</summary>
    /// <param name="cancellationToken">Cancels the read.</param>
    Task<IReadOnlyList<ContactMessage>> ListAsync(CancellationToken cancellationToken = default);
}
