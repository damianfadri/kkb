using System.IO;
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
builder.WebHost.ConfigureKestrel(options =>
    options.Limits.MaxRequestBodySize = 12 * 1024 * 1024);

var app = builder.Build();

app.UseExceptionHandler();

var webRoot = Path.Combine(builder.Environment.ContentRootPath, "wwwroot");
var devDist = Path.GetFullPath(
    Path.Combine(builder.Environment.ContentRootPath, "..", "Kkb.Web", "dist"));
var spaRoot = File.Exists(Path.Combine(webRoot, "index.html"))
    ? webRoot
    : File.Exists(Path.Combine(devDist, "index.html"))
        ? devDist
        : null;

app.MapPost(ScanEndpoint.Route, ScanEndpoint.Handle).DisableAntiforgery();

if (spaRoot is not null)
{
    var provider = new PhysicalFileProvider(spaRoot);
    var indexFile = Path.Combine(spaRoot, "index.html");

    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = provider });
    app.UseStaticFiles(new StaticFileOptions { FileProvider = provider });
    app.MapFallback(async context =>
    {
        if (context.Request.Path.StartsWithSegments("/api"))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }
        context.Response.ContentType = "text/html";
        await context.Response.SendFileAsync(indexFile);
    });
}

app.Run();