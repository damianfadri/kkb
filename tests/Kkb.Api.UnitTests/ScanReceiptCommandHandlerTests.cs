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
                new ScanFailedException("We could not read this receipt.")));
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
        var first = Substitute.For<IReceiptScanner>();
        first
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException(
                    "We could not scan this receipt right now.",
                    detail: "First returned HTTP 500.")));
        var second = Substitute.For<IReceiptScanner>();
        second
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException(
                    "This image does not look like a receipt.",
                    detail: "Second returned an empty items list.")));
        var image = new Image(new MemoryStream([1]), "image/png");
        var handler = new ScanReceiptCommandHandler([first, second]);

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => handler.HandleAsync(
                new ScanReceiptCommand(image),
                CancellationToken.None));

        Assert.Contains(
            "We could not scan this receipt right now.",
            failure.Message);
        Assert.Contains(
            "This image does not look like a receipt.",
            failure.Message);
        Assert.Contains("First returned HTTP 500.", failure.Detail!);
        Assert.Contains(
            "Second returned an empty items list.",
            failure.Detail!);
    }

    [Fact]
    public async Task HandleAsync_DeduplicatesIdenticalFailuresAsync()
    {
        var first = Substitute.For<IReceiptScanner>();
        first
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException("We could not scan this receipt.")));
        var second = Substitute.For<IReceiptScanner>();
        second
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException("We could not scan this receipt.")));
        var image = new Image(new MemoryStream([1]), "image/png");
        var handler = new ScanReceiptCommandHandler([first, second]);

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => handler.HandleAsync(
                new ScanReceiptCommand(image),
                CancellationToken.None));

        Assert.Equal("We could not scan this receipt.", failure.Message);
        Assert.Null(failure.Detail);
    }
}
