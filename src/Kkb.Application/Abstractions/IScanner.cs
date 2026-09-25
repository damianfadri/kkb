using Kkb.Domain;

namespace Kkb.Application.Abstractions;

public interface IScanner
{
    Task<ScannedReceipt> ScanAsync(
        Stream image,
        string contentType,
        CancellationToken cancellationToken);
}