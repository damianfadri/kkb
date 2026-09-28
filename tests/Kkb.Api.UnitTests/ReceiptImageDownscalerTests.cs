using Kkb.Application.Abstractions;
using Kkb.Domain;
using Kkb.Infrastructure.Scanning;
using NSubstitute;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;
using Xunit;
using AppImage = Kkb.Application.Abstractions.Image;
using SharpImage = SixLabors.ImageSharp.Image;

namespace Kkb.Api.UnitTests;

public sealed class ReceiptImageDownscalerTests
{
    [Fact]
    public async Task ScanAsync_PassesThroughSmallImageAsync()
    {
        var bytes = Png(100, 80);
        var capture = Capture();
        var downscaler = new ReceiptImageDownscaler(capture.Inner);

        await downscaler.ScanAsync(
            new AppImage(new MemoryStream(bytes), "image/png"),
            CancellationToken.None);

        Assert.Equal("image/png", capture.ContentType);
        Assert.Equal(bytes, capture.Bytes);
        using var loaded = SharpImage.Load(capture.Bytes);
        Assert.Equal(100, loaded.Width);
        Assert.Equal(80, loaded.Height);
    }

    [Fact]
    public async Task ScanAsync_ShrinksLargeImageAsync()
    {
        var bytes = Png(2000, 3000);
        var capture = Capture();
        var downscaler = new ReceiptImageDownscaler(capture.Inner);

        await downscaler.ScanAsync(
            new AppImage(new MemoryStream(bytes), "image/png"),
            CancellationToken.None);

        Assert.Equal("image/jpeg", capture.ContentType);
        using var loaded = SharpImage.Load(capture.Bytes);
        Assert.True(Math.Max(loaded.Width, loaded.Height) <= 1600);
    }

    [Fact]
    public async Task ScanAsync_FallsBackOnUnknownFormatAsync()
    {
        var bytes = new byte[] { 1, 2, 3 };
        var capture = Capture();
        var downscaler = new ReceiptImageDownscaler(capture.Inner);

        await downscaler.ScanAsync(
            new AppImage(new MemoryStream(bytes), "image/png"),
            CancellationToken.None);

        Assert.Equal("image/png", capture.ContentType);
        Assert.Equal(bytes, capture.Bytes);
    }

    [Fact]
    public async Task ScanAsync_ReadsSourceForEveryAttemptAsync()
    {
        var bytes = Png(100, 80);
        var capture = Capture();
        var downscaler = new ReceiptImageDownscaler(capture.Inner);
        var image = new AppImage(new MemoryStream(bytes), "image/png");

        await downscaler.ScanAsync(image, CancellationToken.None);
        var first = capture.Bytes;
        await downscaler.ScanAsync(image, CancellationToken.None);

        Assert.Equal(bytes, first);
        Assert.Equal(bytes, capture.Bytes);
    }

    private static CaptureState Capture()
    {
        var state = new CaptureState();
        state.Inner
            .ScanAsync(Arg.Any<AppImage>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                using var copy = new MemoryStream();
                call.Arg<AppImage>().Content.CopyTo(copy);
                state.Bytes = copy.ToArray();
                state.ContentType = call.Arg<AppImage>().ContentType;
                return new Receipt(0, 0, []);
            });
        return state;
    }

    private sealed class CaptureState
    {
        public IReceiptScanner Inner { get; } =
            Substitute.For<IReceiptScanner>();

        public byte[] Bytes { get; set; } = [];

        public string ContentType { get; set; } = string.Empty;
    }

    private static byte[] Png(int width, int height)
    {
        using var image = new Image<Rgba32>(width, height);
        using var stream = new MemoryStream();
        image.SaveAsPng(stream);
        return stream.ToArray();
    }
}
