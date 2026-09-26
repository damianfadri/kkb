using Kkb.Application.Abstractions;
using Kkb.Domain;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Processing;

namespace Kkb.Infrastructure.Gemini;

public sealed class ResizingScanner(GeminiClient inner) : IScanner
{
    private const int MaxSide = 1600;
    private const int JpegQuality = 85;
    private const string JpegContentType = "image/jpeg";

    public async Task<ScannedReceipt> ScanAsync(
        Stream image,
        string contentType,
        CancellationToken cancellationToken)
    {
        var prepared = await PrepareAsync(
            image,
            contentType,
            cancellationToken);
        using var stream = prepared.Stream;
        return await inner.ScanAsync(
            stream,
            prepared.ContentType,
            cancellationToken);
    }

    private static async Task<(MemoryStream Stream, string ContentType)>
        PrepareAsync(
            Stream image,
            string contentType,
            CancellationToken cancellationToken)
    {
        var copy = await CopyAsync(image, cancellationToken);
        try
        {
            return await ShrinkAsync(copy, contentType, cancellationToken);
        }
        catch (UnknownImageFormatException)
        {
            copy.Position = 0;
            return (copy, contentType);
        }
    }

    private static async Task<MemoryStream> CopyAsync(
        Stream image,
        CancellationToken cancellationToken)
    {
        var copy = new MemoryStream();
        try
        {
            await image.CopyToAsync(copy, cancellationToken);
        }
        catch
        {
            copy.Dispose();
            throw;
        }
        copy.Position = 0;
        return copy;
    }

    private static async Task<(MemoryStream Stream, string ContentType)>
        ShrinkAsync(
            MemoryStream copy,
            string contentType,
            CancellationToken cancellationToken)
    {
        using var loaded = await Image.LoadAsync(copy, cancellationToken);
        if (Math.Max(loaded.Width, loaded.Height) <= MaxSide)
        {
            return (copy, contentType);
        }
        var scale = (double)MaxSide
            / Math.Max(loaded.Width, loaded.Height);
        loaded.Mutate(context => context.Resize(
            (int)(loaded.Width * scale),
            (int)(loaded.Height * scale)));
        var resized = new MemoryStream();
        try
        {
            await loaded.SaveAsJpegAsync(
                resized,
                new JpegEncoder { Quality = JpegQuality },
                cancellationToken);
        }
        catch
        {
            resized.Dispose();
            throw;
        }
        copy.Dispose();
        resized.Position = 0;
        return (resized, JpegContentType);
    }
}
