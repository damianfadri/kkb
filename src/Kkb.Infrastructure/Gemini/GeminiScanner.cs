using System.Net.Http.Json;
using System.Text.Json;
using Kkb.Application.Abstractions;
using Kkb.Domain;
using Microsoft.Extensions.Options;

namespace Kkb.Infrastructure.Gemini;

public sealed class GeminiScanner(HttpClient http, IOptions<GeminiOptions> options) : IReceiptScanner
{
    private const string BaseUrl = "https://generativelanguage.googleapis.com";

    private const string Prompt =
        """
        Analyze this receipt image. Extract every line item and the service charge.

        Return ONLY a JSON object with this exact structure, no extra text:
        {
          "items": [
            { "name": "Item Name", "quantity": 1, "amount": 0.00, "discount": 0 }
          ],
          "discount": 0,
          "serviceCharge": 0.00
        }

        Rules:
        - "amount" is the VAT-inclusive total for the line (qty × unit price as printed on the receipt).
        - "discount" is a percentage off the line's VAT-inclusive amount (20 means 20%, 0 means none). If the receipt prints the discount as a peso amount, convert it to the percentage of that line's "amount".
        - If a single discount percentage applies to the whole bill, set the top-level "discount" to it and leave every line's "discount" at 0.
        - "quantity" is the count of that item.
        - "serviceCharge" is the total service charge shown on the receipt.
        - If no service charge is shown, use 0.
        - If the image is not a receipt, return an empty "items" list.
        - Return ONLY the JSON object, no markdown formatting.
        """;

    public async Task<Receipt> ScanAsync(
        Image image,
        CancellationToken cancellationToken)
    {
        var apiKey = options.Value.ApiKey;
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException("Set Gemini:ApiKey to scan receipts.");
        }

        var model = options.Value.Model;
        var body = new
        {
            contents = new[]
            {
                new
                {
                    parts = new object[]
                    {
                        new
                        {
                            inlineData = new
                            {
                                mimeType = image.ContentType,
                                data = await image.Content.ToBase64Async(
                                    cancellationToken),
                            },
                        },
                        new { text = Prompt },
                    },
                },
            },
        };

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"{BaseUrl}/v1beta/models/{model}:generateContent?key={Uri.EscapeDataString(apiKey)}")
        {
            Content = new StringContent(
                JsonSerializer.Serialize(body, JsonSerializerOptions.Web),
                System.Text.Encoding.UTF8,
                "application/json"),
        };

        var response = await http.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            throw new ScanFailedException(
                $"Gemini could not read this receipt ({(int)response.StatusCode}).");
        }

        var json = await response.Content.ReadFromJsonAsync<GeminiResponse>(
            JsonSerializerOptions.Web,
            cancellationToken: cancellationToken);
        var text = json?.Candidates?.FirstOrDefault()?.Content?.Parts
            ?.FirstOrDefault()?.Text;
        if (string.IsNullOrWhiteSpace(text))
        {
            throw new ScanFailedException(
                "Gemini returned nothing for this receipt.");
        }

        return ParseReceipt(text);
    }

    private Receipt ParseReceipt(string text)
    {
        ReceiptDto? receipt;
        try
        {
            receipt = JsonSerializer.Deserialize<ReceiptDto>(
                StripCodeFences(text),
                JsonSerializerOptions.Web);
        }
        catch (JsonException jsonException)
        {
            throw new ScanFailedException(
                "Gemini returned text that was not JSON.",
                jsonException);
        }

        var items = receipt?.Items;
        if (items is null)
        {
            throw new ScanFailedException(
                "Gemini response is missing the items list.");
        }

        if (items.Count == 0)
        {
            throw new ScanFailedException(
                "This image does not look like a receipt.");
        }

        var scannedItems = new List<ReceiptItem>(items.Count);
        foreach (var item in items)
        {
            scannedItems.Add(new ReceiptItem(
                (item.Name ?? string.Empty).Trim(),
                (int)Math.Floor(item.Quantity ?? 1),
                item.Amount ?? 0,
                item.Discount ?? 0));
        }

        return new Receipt(
            receipt?.ServiceCharge ?? 0,
            receipt?.Discount ?? 0,
            scannedItems);
    }

    private string StripCodeFences(string text)
    {
        var trimmed = text.Trim();
        if (!trimmed.StartsWith("```"))
        {
            return trimmed;
        }

        var newline = trimmed.IndexOf('\n');
        if (newline < 0)
        {
            return string.Empty;
        }

        return trimmed.Remove(0, newline + 1).TrimEnd('`').Trim();
    }

    private sealed record GeminiResponse(
        IReadOnlyList<GeminiCandidate>? Candidates);

    private sealed record GeminiCandidate(
        GeminiContent? Content);

    private sealed record GeminiContent(
        IReadOnlyList<GeminiPart>? Parts);

    private sealed record GeminiPart(
        string? Text);

    private sealed record ReceiptDto(
        decimal? ServiceCharge,
        decimal? Discount,
        IReadOnlyList<ItemDto>? Items);

    private sealed record ItemDto(
        string? Name,
        decimal? Quantity,
        decimal? Amount,
        decimal? Discount);
}
