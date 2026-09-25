using Kkb.Domain;

namespace Kkb.Application.Abstractions;

public interface IGeminiClient
{
    Task<ScannedReceipt> ScanAsync(
        Stream image,
        string contentType,
        CancellationToken cancellationToken);
}