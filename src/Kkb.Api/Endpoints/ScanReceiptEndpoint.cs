using Kkb.Application.Abstractions;
using Kkb.Application.Commands;
using Kkb.Domain;

namespace Kkb.Api.Endpoints;

public sealed class ScanReceiptEndpoint(
    ICommandHandler<ScanReceiptCommand, Receipt> handler)
{
    public const string Route = "/api/receipts/scan";

    private const long MaxImageLength = 10 * 1024 * 1024;

    private static readonly HashSet<string> AllowedContentTypes =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/heic",
            "image/heif",
            "image/heic-sequence",
            "image/heif-sequence",
        };

    public async Task<IResult> HandleAsync(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file.Length > MaxImageLength)
        {
            return Results.Problem(
                detail: "Receipt image is too large. The limit is 10 MB.",
                statusCode: StatusCodes.Status413PayloadTooLarge);
        }

        if (!AllowedContentTypes.Contains(file.ContentType))
        {
            return Results.Problem(
                detail: $"Unsupported image type: {file.ContentType}.",
                statusCode: StatusCodes.Status415UnsupportedMediaType);
        }

        using var stream = new MemoryStream();
        await file.CopyToAsync(stream, cancellationToken);
        stream.Position = 0;

        var receipt = await handler.HandleAsync(
            new ScanReceiptCommand(new Image(stream, file.ContentType)),
            cancellationToken);

        return Results.Ok(receipt);
    }
}
