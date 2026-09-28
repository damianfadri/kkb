using Kkb.Application.Abstractions;
using Kkb.Domain;

namespace Kkb.Application.Commands;

public sealed class ScanReceiptCommandHandler(IEnumerable<IReceiptScanner> scanners)
    : ICommandHandler<ScanReceiptCommand, Receipt>
{
    public async Task<Receipt> HandleAsync(
        ScanReceiptCommand command,
        CancellationToken cancellationToken)
    {
        var failures = new List<ScanFailedException>();
        foreach (var scanner in scanners)
        {
            try
            {
                return await scanner.ScanAsync(
                    command.Image,
                    cancellationToken);
            }
            catch (ScanFailedException failure)
            {
                failures.Add(failure);
            }
        }

        if (failures.Count == 0)
        {
            throw new InvalidOperationException(
                "No receipt scanner is configured.");
        }

        if (failures.Count == 1)
        {
            throw failures[0];
        }

        var message = string.Join(
            " ",
            failures
                .Select(failure => failure.Message)
                .Distinct());
        var detail = string.Join(
            " ",
            failures
                .Select(failure => failure.Detail)
                .Where(value => !string.IsNullOrWhiteSpace(value)));
        throw new ScanFailedException(
            message,
            failures[0],
            detail.Length == 0 ? null : detail);
    }
}
