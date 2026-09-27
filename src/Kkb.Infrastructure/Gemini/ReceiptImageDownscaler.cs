using Kkb.Application.Abstractions;
using Kkb.Domain;
using SixLabors.ImageSharp;

namespace Kkb.Infrastructure.Gemini;

public sealed class ReceiptImageDownscaler(IReceiptScanner inner)
    : IReceiptScanner
{
    public async Task<Receipt> ScanAsync(
        Application.Abstractions.Image image,
        CancellationToken cancellationToken)
    {
        var copy = await image.Content.CopyAsync(cancellationToken);
        Application.Abstractions.Image prepared;
        try
        {
            prepared = await copy.ShrinkAsync(
                image.ContentType,
                cancellationToken);
        }
        catch (UnknownImageFormatException)
        {
            copy.Position = 0;
            prepared = new Application.Abstractions.Image(copy, image.ContentType);
        }

        using var stream = prepared.Content;
        return await inner.ScanAsync(
            prepared,
            cancellationToken);
    }
}
