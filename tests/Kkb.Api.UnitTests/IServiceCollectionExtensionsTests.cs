using Kkb.Application.Abstractions;
using Kkb.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class IServiceCollectionExtensionsTests
{
    [Fact]
    public void AddInfrastructure_RegistersNoScannerWithoutKeys()
    {
        var scanners = Scanners([]);

        Assert.Empty(scanners);
    }

    [Fact]
    public void AddInfrastructure_RegistersGeminiScannerWithKey()
    {
        var scanners = Scanners(new Dictionary<string, string?>
        {
            ["Gemini:ApiKey"] = "key",
        });

        Assert.Single(scanners);
    }

    [Fact]
    public void AddInfrastructure_RegistersOpenRouterScannerWithKey()
    {
        var scanners = Scanners(new Dictionary<string, string?>
        {
            ["OpenRouter:ApiKey"] = "key",
        });

        Assert.Single(scanners);
    }

    [Fact]
    public void AddInfrastructure_RegistersBothScannersWithBothKeys()
    {
        var scanners = Scanners(new Dictionary<string, string?>
        {
            ["Gemini:ApiKey"] = "key",
            ["OpenRouter:ApiKey"] = "key",
        });

        Assert.Equal(2, scanners.Count());
    }

    private static IEnumerable<IReceiptScanner> Scanners(
        Dictionary<string, string?> settings)
    {
        IConfiguration configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(settings)
            .Build();
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddInfrastructure(configuration);
        return services.BuildServiceProvider()
            .GetServices<IReceiptScanner>();
    }
}
