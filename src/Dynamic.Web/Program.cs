// Entry point for Dynamic.Web: wires up services, middleware, Razor Pages and the /api endpoints.
//
// Layout of the app:
//   Pages/      Razor Pages (server-rendered HTML styled with Tailwind)
//   Endpoints/  Minimal API endpoints under /api (JSON)
//   Services/   Data access behind interfaces; in-memory for the prototype, database later
//   Models/     Records and option classes shared by pages and endpoints
//   Styles/     Tailwind source (compiled to wwwroot/css/site.css on build)

using System.Text.Encodings.Web;
using System.Text.Json.Serialization;
using System.Text.Unicode;
using System.Threading.RateLimiting;
using Dynamic.Web.Endpoints;
using Dynamic.Web.Models;
using Dynamic.Web.Services;
using Microsoft.Extensions.WebEncoders;

var builder = WebApplication.CreateBuilder(args);

// ---- Configuration ---------------------------------------------------------------------

// Club details from appsettings.json "Club". Validated at startup so a typo fails fast.
builder.Services.AddOptions<ClubOptions>()
    .Bind(builder.Configuration.GetSection(ClubOptions.SectionName))
    .ValidateDataAnnotations()
    .ValidateOnStart();

// ---- Application services --------------------------------------------------------------

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<ClubClock>();

// Prototype: in-memory data. Swap these two lines for database-backed implementations later.
builder.Services.AddSingleton<IClubContentService, InMemoryClubContentService>();
builder.Services.AddSingleton<IContactMessageStore, InMemoryContactMessageStore>();

// ---- Web framework ---------------------------------------------------------------------

builder.Services.AddRazorPages();

// Write Bulgarian text from code as-is, instead of the default "&#x422;..." entities for every non-Latin letter.
builder.Services.Configure<WebEncoderOptions>(options =>
    options.TextEncoderSettings = new TextEncoderSettings(
        UnicodeRanges.BasicLatin, UnicodeRanges.Cyrillic, UnicodeRanges.GeneralPunctuation, UnicodeRanges.Latin1Supplement));

// Generate lower-case links (/training rather than /Training): they read better and are what people type.
builder.Services.Configure<RouteOptions>(options => options.LowercaseUrls = true);

// API JSON: enums as text ("Monday", "Hall") instead of numbers.
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

// The contact form allows 5 messages per 10 minutes per IP address to keep spam down.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(ClubApiEndpoints.ContactRateLimitPolicy, httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(10),
            }));
});

// Planned: ASP.NET Core Identity for club staff (reading contact messages, editing the schedule).
// builder.Services.AddDbContext<...>(); builder.Services.AddIdentity...(); builder.Services.AddAuthorization(...);

var app = builder.Build();

// ---- HTTP pipeline ---------------------------------------------------------------------

if (app.Environment.IsDevelopment())
{
    // OpenAPI document of the /api endpoints at /openapi/v1.json.
    app.MapOpenApi();
}
else
{
    app.UseExceptionHandler("/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
// Friendly HTML error pages (e.g. 404) for the website only; /api keeps plain status codes for API clients.
app.UseWhen(
    context => !context.Request.Path.StartsWithSegments("/api"),
    branch => branch.UseStatusCodePagesWithReExecute("/Error", "?statusCode={0}"));

// Serves wwwroot from disk, which picks up the Tailwind output generated during the build.
app.UseStaticFiles();

app.UseRouting();
app.UseRateLimiter();

// Planned: app.UseAuthentication(); app.UseAuthorization(); once Identity is added.

app.MapRazorPages();
app.MapClubApi();

app.Run();
