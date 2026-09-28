using Kkb.Application.Abstractions;
using Kkb.Domain;
using SixLabors.ImageSharp;

namespace Kkb.Infrastructure.Scanning;

public sealed class ReceiptImageDownscaler(IReceiptScanner inner)
    : IReceiptScanner
{
    public async Task<Receipt> ScanAsync(
        Kkb.Application.Abstractions.Image image,
        CancellationToken cancellationToken)
    {
        if (image.Content.CanSeek)
        {
            image.Content.Position = 0;
        }

        var copy = await image.Content.CopyAsync(cancellationToken);
        Kkb.Application.Abstractions.Image prepared;
        try
        {
            prepared = await copy.ShrinkAsync(
                image.ContentType,
                cancellationToken);
        }
        catch (UnknownImageFormatException)
        {
            copy.Position = 0;
            prepared = new Kkb.Application.Abstractions.Image(
                copy,
                image.ContentType);
        }

        using var stream = prepared.Content;
        return await inner.ScanAsync(
            prepared,
            cancellationToken);
    }
}
