using Kkb.Application.Abstractions;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace Kkb.Api.IntegrationTests;

public abstract class LiveScannerTests : IDisposable
{
    private readonly WebApplicationFactory<Program> _factory;

    protected LiveScannerTests()
    {
        _factory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder => builder.ConfigureAppConfiguration(
                (_, configuration) => configuration
                    .AddUserSecrets(typeof(Program).Assembly)
                    .AddEnvironmentVariables()));
        _factory.CreateClient();
    }

    protected IServiceProvider Services => _factory.Services;

    protected static Image ReceiptImage()
    {
        var path = Path.Combine(AppContext.BaseDirectory, "receipt.png");
        var bytes = File.ReadAllBytes(path);
        return new Image(new MemoryStream(bytes), "image/png");
    }

    public void Dispose() => _factory.Dispose();
}
