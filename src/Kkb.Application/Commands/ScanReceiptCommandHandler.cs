using Kkb.Application.Abstractions;
using Kkb.Domain;

namespace Kkb.Application.Commands;

public sealed class ScanReceiptCommandHandler(IReceiptScanner scanner)
    : ICommandHandler<ScanReceiptCommand, Receipt>
{
    public Task<Receipt> HandleAsync(
        ScanReceiptCommand command,
        CancellationToken cancellationToken) =>
        scanner.ScanAsync(command.Image, cancellationToken);
}
