using Kkb.Application.Abstractions;
using Kkb.Application.Commands;
using Kkb.Domain;
using NSubstitute;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class ScanReceiptCommandHandlerTests
{
    [Fact]
    public async Task HandleAsync_ForwardsImageToScannerAsync()
    {
        var scanner = Substitute.For<IReceiptScanner>();
        var image = new Image(new MemoryStream([1, 2, 3]), "image/png");
        var receipt = new Receipt(0, 0, []);
        scanner
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(receipt);
        var handler = new ScanReceiptCommandHandler(scanner);

        var result = await handler.HandleAsync(
            new ScanReceiptCommand(image),
            CancellationToken.None);

        Assert.Same(receipt, result);
        await scanner.Received(1).ScanAsync(image, Arg.Any<CancellationToken>());
    }
}
