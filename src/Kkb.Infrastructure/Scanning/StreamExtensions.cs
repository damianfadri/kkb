using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Processing;

namespace Kkb.Infrastructure.Scanning;

public static class StreamExtensions
{
    private const int MaxSide = 1600;
    private const int JpegQuality = 85;
    private const string JpegContentType = "image/jpeg";

    public static async Task<string> ToBase64Async(
        this Stream stream,
        CancellationToken cancellationToken)
    {
        using var memory = new MemoryStream();
        await stream.CopyToAsync(memory, cancellationToken);
        return Convert.ToBase64String(memory.ToArray());
    }

    public static async Task<MemoryStream> CopyAsync(
        this Stream image,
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

    public static async Task<Kkb.Application.Abstractions.Image> ShrinkAsync(
        this Stream copy,
        string contentType,
        CancellationToken cancellationToken)
    {
        using var loaded = await SixLabors.ImageSharp.Image.LoadAsync(
            copy,
            cancellationToken);
        var longestSide = Math.Max(loaded.Width, loaded.Height);
        if (longestSide <= MaxSide)
        {
            copy.Position = 0;
            return new Kkb.Application.Abstractions.Image(copy, contentType);
        }

        var scale = (double)MaxSide / longestSide;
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
        return new Kkb.Application.Abstractions.Image(resized, JpegContentType);
    }
}
