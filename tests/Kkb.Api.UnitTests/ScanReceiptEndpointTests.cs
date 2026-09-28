using Kkb.Api.Endpoints;
using Kkb.Application.Abstractions;
using Kkb.Application.Commands;
using Kkb.Domain;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using NSubstitute;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class ScanReceiptEndpointTests
{
    [Fact]
    public async Task HandleAsync_RejectsOversizedImageAsync()
    {
        var handler = Substitute.For<ICommandHandler<ScanReceiptCommand, Receipt>>();
        var endpoint = new ScanReceiptEndpoint(handler);
        var file = Substitute.For<IFormFile>();
        file.Length.Returns(11 * 1024 * 1024);
        file.ContentType.Returns("image/jpeg");

        var result = await endpoint.HandleAsync(file, CancellationToken.None);

        var problem = Assert.IsType<ProblemHttpResult>(result);
        Assert.Equal(StatusCodes.Status413PayloadTooLarge, problem.StatusCode);
        await handler
            .DidNotReceive()
            .HandleAsync(Arg.Any<ScanReceiptCommand>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData("application/pdf")]
    [InlineData("image/gif")]
    [InlineData("text/plain")]
    public async Task HandleAsync_RejectsUnsupportedTypeAsync(string contentType)
    {
        var handler = Substitute.For<ICommandHandler<ScanReceiptCommand, Receipt>>();
        var endpoint = new ScanReceiptEndpoint(handler);
        var file = Substitute.For<IFormFile>();
        file.Length.Returns(1024);
        file.ContentType.Returns(contentType);

        var result = await endpoint.HandleAsync(file, CancellationToken.None);

        var problem = Assert.IsType<ProblemHttpResult>(result);
        Assert.Equal(StatusCodes.Status415UnsupportedMediaType, problem.StatusCode);
        await handler
            .DidNotReceive()
            .HandleAsync(Arg.Any<ScanReceiptCommand>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData("image/jpeg")]
    [InlineData("image/png")]
    [InlineData("image/webp")]
    [InlineData("image/heic")]
    [InlineData("IMAGE/PNG")]
    public async Task HandleAsync_ScansAcceptedImageAsync(string contentType)
    {
        var bytes = new byte[] { 1, 2, 3 };
        byte[] sent = [];
        var handler = Substitute.For<ICommandHandler<ScanReceiptCommand, Receipt>>();
        handler
            .HandleAsync(Arg.Any<ScanReceiptCommand>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                using var copy = new MemoryStream();
                call.Arg<ScanReceiptCommand>().Image.Content.CopyTo(copy);
                sent = copy.ToArray();
                return new Receipt(0, 0, []);
            });
        var endpoint = new ScanReceiptEndpoint(handler);
        var file = Substitute.For<IFormFile>();
        file.Length.Returns(bytes.Length);
        file.ContentType.Returns(contentType);
        file
            .CopyToAsync(Arg.Any<Stream>(), Arg.Any<CancellationToken>())
            .Returns(call =>
            {
                call.Arg<Stream>().Write(bytes, 0, bytes.Length);
                return Task.CompletedTask;
            });

        var result = await endpoint.HandleAsync(file, CancellationToken.None);

        var ok = Assert.IsType<Ok<Receipt>>(result);
        Assert.Equal(StatusCodes.Status200OK, ok.StatusCode);
        Assert.Equal(bytes, sent);
    }
}
