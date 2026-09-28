using Kkb.Application.Abstractions;
using Kkb.Application.Commands;
using Kkb.Domain;
using Microsoft.Extensions.Logging;
using NSubstitute;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class ScanReceiptCommandHandlerLoggerTests
{
    [Fact]
    public async Task HandleAsync_PassesThroughReceiptAsync()
    {
        var inner = Substitute.For<ICommandHandler<ScanReceiptCommand, Receipt>>();
        var receipt = new Receipt(0, 0, []);
        inner
            .HandleAsync(Arg.Any<ScanReceiptCommand>(), Arg.Any<CancellationToken>())
            .Returns(receipt);
        var logger = new FakeLogger<ScanReceiptCommandHandlerLogger>();
        var handler = new ScanReceiptCommandHandlerLogger(inner, logger);
        var command = new ScanReceiptCommand(
            new Image(new MemoryStream([1]), "image/png"));

        var result = await handler.HandleAsync(command, CancellationToken.None);

        Assert.Same(receipt, result);
        Assert.Empty(logger.Entries);
    }

    [Fact]
    public async Task HandleAsync_RethrowsScanFailureAfterWarningAsync()
    {
        var inner = Substitute.For<ICommandHandler<ScanReceiptCommand, Receipt>>();
        inner
            .HandleAsync(Arg.Any<ScanReceiptCommand>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException("We could not read this receipt.")));
        var logger = new FakeLogger<ScanReceiptCommandHandlerLogger>();
        var handler = new ScanReceiptCommandHandlerLogger(inner, logger);
        var command = new ScanReceiptCommand(
            new Image(new MemoryStream([1]), "image/png"));

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => handler.HandleAsync(command, CancellationToken.None));

        Assert.Equal("We could not read this receipt.", failure.Message);
        var entry = Assert.Single(logger.Entries);
        Assert.Equal(LogLevel.Warning, entry.Level);
        Assert.Equal("Scan failed: We could not read this receipt.", entry.Message);
    }

    [Fact]
    public async Task HandleAsync_LogsTechnicalDetailAsync()
    {
        var inner = Substitute.For<ICommandHandler<ScanReceiptCommand, Receipt>>();
        inner
            .HandleAsync(Arg.Any<ScanReceiptCommand>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(
                new ScanFailedException(
                    "We could not read this receipt.",
                    detail: "Gemini returned HTTP 429.")));
        var logger = new FakeLogger<ScanReceiptCommandHandlerLogger>();
        var handler = new ScanReceiptCommandHandlerLogger(inner, logger);
        var command = new ScanReceiptCommand(
            new Image(new MemoryStream([1]), "image/png"));

        await Assert.ThrowsAsync<ScanFailedException>(
            () => handler.HandleAsync(command, CancellationToken.None));

        var entry = Assert.Single(logger.Entries);
        Assert.Equal(LogLevel.Warning, entry.Level);
        Assert.Equal("Scan failed: Gemini returned HTTP 429.", entry.Message);
    }

    [Fact]
    public async Task HandleAsync_RethrowsUnexpectedErrorAfterErrorAsync()
    {
        var inner = Substitute.For<ICommandHandler<ScanReceiptCommand, Receipt>>();
        inner
            .HandleAsync(Arg.Any<ScanReceiptCommand>(), Arg.Any<CancellationToken>())
            .Returns(Task.FromException<Receipt>(new InvalidOperationException("Boom.")));
        var logger = new FakeLogger<ScanReceiptCommandHandlerLogger>();
        var handler = new ScanReceiptCommandHandlerLogger(inner, logger);
        var command = new ScanReceiptCommand(
            new Image(new MemoryStream([1]), "image/png"));

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => handler.HandleAsync(command, CancellationToken.None));

        var entry = Assert.Single(logger.Entries);
        Assert.Equal(LogLevel.Error, entry.Level);
    }

    private sealed class FakeLogger<T> : ILogger<T>
    {
        public List<(LogLevel Level, string Message)> Entries { get; } = [];

        IDisposable ILogger.BeginScope<TState>(TState state) => EmptyScope.Instance;

        private sealed class EmptyScope : IDisposable
        {
            public static readonly EmptyScope Instance = new();

            public void Dispose()
            {
            }
        }

        bool ILogger.IsEnabled(LogLevel logLevel) => true;

        void ILogger.Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter) =>
            Entries.Add((logLevel, formatter(state, exception)));
    }
}
