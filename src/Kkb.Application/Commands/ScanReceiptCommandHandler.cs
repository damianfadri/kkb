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
                "No receipt scanner is configured. Set Gemini:ApiKey or OpenRouter:ApiKey.");
        }

        if (failures.Count == 1)
        {
            throw failures[0];
        }

        throw new ScanFailedException(
            string.Join(" ", failures.Select(failure => failure.Message)),
            failures[0]);
    }
}
