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
        var handler = new ScanReceiptCommandHandler([scanner]);

        var result = await handler.HandleAsync(
            new ScanReceiptCommand(image),
            CancellationToken.None);

        Assert.Same(receipt, result);
        await scanner.Received(1).ScanAsync(image, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task HandleAsync_TriesNextScannerAfterFailureAsync()
    {
        var failing = Substitute.For<IReceiptScanner>();
        failing
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException("Gemini could not read this receipt.")));
        var succeeding = Substitute.For<IReceiptScanner>();
        var receipt = new Receipt(1, 0, []);
        succeeding
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(receipt);
        var image = new Image(new MemoryStream([1]), "image/png");
        var handler = new ScanReceiptCommandHandler([failing, succeeding]);

        var result = await handler.HandleAsync(
            new ScanReceiptCommand(image),
            CancellationToken.None);

        Assert.Same(receipt, result);
        await succeeding
            .Received(1)
            .ScanAsync(image, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task HandleAsync_ThrowsWithoutScannerAsync()
    {
        var handler = new ScanReceiptCommandHandler([]);
        var image = new Image(new MemoryStream([1]), "image/png");

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => handler.HandleAsync(
                new ScanReceiptCommand(image),
                CancellationToken.None));
    }

    [Fact]
    public async Task HandleAsync_CombinesFailuresWhenAllScannersFailAsync()
    {
        var gemini = Substitute.For<IReceiptScanner>();
        gemini
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException("Gemini could not read this receipt.")));
        var openRouter = Substitute.For<IReceiptScanner>();
        openRouter
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException("OpenRouter could not read this receipt.")));
        var image = new Image(new MemoryStream([1]), "image/png");
        var handler = new ScanReceiptCommandHandler([gemini, openRouter]);

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => handler.HandleAsync(
                new ScanReceiptCommand(image),
                CancellationToken.None));

        Assert.Contains("Gemini", failure.Message);
        Assert.Contains("OpenRouter", failure.Message);
    }
}
