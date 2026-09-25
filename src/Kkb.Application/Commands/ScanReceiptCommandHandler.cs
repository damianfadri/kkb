using Kkb.Application.Abstractions;
using Kkb.Domain;

namespace Kkb.Application.Commands;

public sealed class ScanReceiptCommandHandler(IGeminiClient gemini)
    : ICommandHandler<ScanReceiptCommand, ScannedReceipt>
{
    public Task<ScannedReceipt> HandleAsync(
        ScanReceiptCommand command,
        CancellationToken cancellationToken) =>
        gemini.ScanAsync(command.Image, command.ContentType, cancellationToken);
}