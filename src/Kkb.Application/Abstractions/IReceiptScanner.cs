using Kkb.Domain;

namespace Kkb.Application.Abstractions;

public interface IReceiptScanner
{
    Task<Receipt> ScanAsync(
        Image image,
        CancellationToken cancellationToken);
}
