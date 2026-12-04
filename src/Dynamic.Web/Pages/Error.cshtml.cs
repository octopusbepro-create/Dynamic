using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Dynamic.Web.Pages;

/// <summary>
/// Error page for unhandled exceptions (production) and for status codes such as 404,
/// re-executed by the status-code middleware configured in <c>Program.cs</c>.
/// </summary>
[ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
[IgnoreAntiforgeryToken]
public sealed class ErrorModel : PageModel
{
    /// <summary>The HTTP status code being shown, e.g. 404. Defaults to 500.</summary>
    public int StatusCodeShown { get; private set; } = 500;

    /// <summary>Trace identifier of the failed request, for matching against server logs.</summary>
    public string? RequestId { get; private set; }

    /// <summary>Whether the error is "page not found" rather than a server failure.</summary>
    public bool IsNotFound => StatusCodeShown == StatusCodes.Status404NotFound;

    /// <summary>Handles GET requests to the error page.</summary>
    /// <param name="statusCode">The original status code, passed by the status-code middleware.</param>
    public void OnGet(int? statusCode) => Prepare(statusCode);

    /// <summary>Handles a failed POST re-executed by the exception handler.</summary>
    /// <param name="statusCode">The original status code, if any.</param>
    public void OnPost(int? statusCode) => Prepare(statusCode);

    private void Prepare(int? statusCode)
    {
        StatusCodeShown = statusCode ?? 500;
        RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier;
        Response.StatusCode = StatusCodeShown;
    }
}
