using System.Collections.Concurrent;
using Dynamic.Web.Models;

namespace Dynamic.Web.Services;

/// <summary>
/// Thread-safe, in-memory <see cref="IContactMessageStore"/> for the prototype.
/// Messages are lost when the app restarts.
/// </summary>
/// <param name="timeProvider">Supplies the receive time; injectable for tests.</param>
/// <param name="logger">Logs each received message so it can be seen in the console during the demo.</param>
public sealed class InMemoryContactMessageStore(TimeProvider timeProvider, ILogger<InMemoryContactMessageStore> logger)
    : IContactMessageStore
{
    private readonly ConcurrentDictionary<Guid, ContactMessage> _messages = new();

    /// <inheritdoc />
    public Task<ContactMessage> AddAsync(ContactRequest request, CancellationToken cancellationToken = default)
    {
        var message = new ContactMessage(
            Guid.NewGuid(),
            timeProvider.GetUtcNow(),
            request.Name.Trim(),
            NullIfBlank(request.Email),
            NullIfBlank(request.Phone),
            NullIfBlank(request.Topic),
            request.Message.Trim());

        _messages[message.Id] = message;

        // Only the id and topic are logged: names, e-mails and phones are personal data.
        logger.LogInformation("Contact message {MessageId} received (topic: {Topic}).", message.Id, message.Topic ?? "general");

        return Task.FromResult(message);
    }

    /// <inheritdoc />
    public Task<IReadOnlyList<ContactMessage>> ListAsync(CancellationToken cancellationToken = default)
    {
        IReadOnlyList<ContactMessage> list = _messages.Values.OrderByDescending(m => m.ReceivedAt).ToList();
        return Task.FromResult(list);
    }

    private static string? NullIfBlank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
