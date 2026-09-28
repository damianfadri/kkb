using System.Threading.RateLimiting;
using Kkb.Api;
using Kkb.Api.Endpoints;
using Kkb.Application;
using Kkb.Infrastructure;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ScanExceptionHandler>();
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddSingleton<AppVersion>();
builder.Services.AddScoped<ScanReceiptEndpoint>();
builder.Services.AddScoped<HealthEndpoint>();

var rateLimit = builder.Configuration
    .GetSection(RateLimitSettings.SectionName)
    .Get<RateLimitSettings>() ?? new RateLimitSettings();

var globalLimiter = new FixedWindowRateLimiter(
    FixedWindowOptions(rateLimit.Global));

builder.Services.AddRateLimiter(options =>
{
    options.OnRejected = async (context, cancellationToken) =>
    {
        var httpContext = context.HttpContext;
        await httpContext.Request.Body.CopyToAsync(
            Stream.Null, cancellationToken);
        httpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await httpContext.Response.WriteAsJsonAsync(
            new { detail = "Too many scans. Wait a minute and try again." },
            options: null,
            contentType: "application/problem+json",
            cancellationToken: cancellationToken);
    };
    options.AddPolicy(RateLimitSettings.PolicyName, httpContext =>
        RateLimitPartition.Get(
            httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => RateLimiter.CreateChained(
                FixedWindowLimiter(rateLimit.PerIp),
                globalLimiter)));
});

FixedWindowRateLimiterOptions FixedWindowOptions(WindowLimit limit) => new()
{
    AutoReplenishment = true,
    PermitLimit = limit.PermitLimit,
    Window = TimeSpan.FromSeconds(limit.WindowSeconds),
    QueueLimit = 0,
};

FixedWindowRateLimiter FixedWindowLimiter(WindowLimit limit) =>
    new(FixedWindowOptions(limit));

builder.WebHost.ConfigureKestrel(options =>
    options.Limits.MaxRequestBodySize = 12 * 1024 * 1024);

var app = builder.Build();

app.UseExceptionHandler();
app.UseRateLimiter();

var webRoot = Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
var devDist = Path.GetFullPath(
    Path.Combine(builder.Environment.ContentRootPath, "..", "Kkb.Web", "dist"));
string? spaRoot = null;
if (File.Exists(Path.Combine(webRoot, "index.html")))
{
    spaRoot = webRoot;
}
else if (File.Exists(Path.Combine(devDist, "index.html")))
{
    spaRoot = devDist;
}

app.MapPost(
    ScanReceiptEndpoint.Route,
    (
        IFormFile file,
        ScanReceiptEndpoint endpoint,
        CancellationToken cancellationToken) =>
        endpoint.HandleAsync(file, cancellationToken))
    .DisableAntiforgery()
    .RequireRateLimiting(RateLimitSettings.PolicyName);

app.MapGet(
    HealthEndpoint.Route,
    (HealthEndpoint endpoint) => endpoint.Handle());

if (spaRoot is not null)
{
    var provider = new PhysicalFileProvider(spaRoot);
    var indexFile = Path.Combine(spaRoot, "index.html");

    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = provider });
    app.UseStaticFiles(new StaticFileOptions { FileProvider = provider });
    app.MapFallback(async (HttpContext context, CancellationToken cancellationToken) =>
    {
        if (context.Request.Path.StartsWithSegments("/api"))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        context.Response.ContentType = "text/html";
        await context.Response.SendFileAsync(indexFile, cancellationToken);
    });
}

app.Run();
