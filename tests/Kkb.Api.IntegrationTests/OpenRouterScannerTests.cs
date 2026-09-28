using Kkb.Infrastructure.OpenRouter;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Kkb.Api.IntegrationTests;

[Trait("Category", "Integration")]
public sealed class OpenRouterScannerTests : LiveScannerTests
{
    [Fact]
    public async Task ScanAsync_ReadsReceiptWithLiveKeyAsync()
    {
        var scanner = Services.GetService<OpenRouterScanner>();
        if (scanner is null)
        {
            return;
        }

        var receipt = await scanner.ScanAsync(
            ReceiptImage(),
            CancellationToken.None);

        Assert.NotEmpty(receipt.Items);
        Assert.All(
            receipt.Items,
            item => Assert.False(string.IsNullOrWhiteSpace(item.Name)));
        Assert.True(receipt.ServiceCharge >= 0);
    }
}
