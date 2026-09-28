using Kkb.Application.Abstractions;
using Kkb.Domain;
using Microsoft.Extensions.Logging;

namespace Kkb.Application.Commands;

public sealed class ScanReceiptCommandHandlerLogger(
    ICommandHandler<ScanReceiptCommand, Receipt> inner,
    ILogger<ScanReceiptCommandHandlerLogger> logger)
    : ICommandHandler<ScanReceiptCommand, Receipt>
{
    public async Task<Receipt> HandleAsync(
        ScanReceiptCommand command,
        CancellationToken cancellationToken)
    {
        try
        {
            return await inner.HandleAsync(command, cancellationToken);
        }
        catch (ScanFailedException scanFailure)
        {
            logger.LogWarning(
                scanFailure,
                "Scan failed: {Detail}",
                scanFailure.Detail ?? scanFailure.Message);
            throw;
        }
        catch (Exception exception)
        {
            logger.LogError(
                exception,
                "Unexpected server error: {Detail}",
                exception.Message);
            throw;
        }
    }
}
