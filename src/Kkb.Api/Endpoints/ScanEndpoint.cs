using Kkb.Application.Abstractions;
using Kkb.Application.Commands;
using Kkb.Domain;

namespace Kkb.Api.Endpoints;

public static class ScanEndpoint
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

    public static async Task<IResult> Handle(
        IFormFile file,
        ICommandHandler<ScanReceiptCommand, ScannedReceipt> handler,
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
            new ScanReceiptCommand(stream, file.ContentType),
            cancellationToken);

        return Results.Ok(receipt);
    }
}