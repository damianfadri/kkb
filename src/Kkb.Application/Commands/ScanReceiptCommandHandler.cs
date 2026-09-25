using Kkb.Application.Abstractions;
using Kkb.Domain;

namespace Kkb.Application.Commands;

public sealed class ScanReceiptCommandHandler(IScanner scanner)
    : ICommandHandler<ScanReceiptCommand, ScannedReceipt>
{
    public Task<ScannedReceipt> HandleAsync(
        ScanReceiptCommand command,
        CancellationToken cancellationToken) =>
        scanner.ScanAsync(command.Image, command.ContentType, cancellationToken);
}