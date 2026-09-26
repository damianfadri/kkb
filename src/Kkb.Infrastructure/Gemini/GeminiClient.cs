using System.Net.Http.Json;
using System.Text.Json;
using Kkb.Application.Abstractions;
using Kkb.Domain;
using Microsoft.Extensions.Options;

namespace Kkb.Infrastructure.Gemini;

public sealed class GeminiClient(HttpClient http, IOptions<GeminiOptions> options) : IScanner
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
        - Return ONLY the JSON object, no markdown formatting.
        """;

    public async Task<ScannedReceipt> ScanAsync(
        Stream image,
        string contentType,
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
                                mimeType = contentType,
                                data = await ToBase64Async(image, cancellationToken),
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
            throw new InvalidOperationException(
                $"Gemini could not read this receipt ({(int)response.StatusCode}).");
        }

        var json = await response.Content.ReadFromJsonAsync<JsonElement>(
            cancellationToken: cancellationToken);
        if (!json.TryGetProperty("candidates", out var candidates)
            || candidates.ValueKind != JsonValueKind.Array
            || candidates.GetArrayLength() == 0
            || !candidates[0].TryGetProperty("content", out var content)
            || !content.TryGetProperty("parts", out var parts)
            || parts.ValueKind != JsonValueKind.Array
            || parts.GetArrayLength() == 0
            || !parts[0].TryGetProperty("text", out var textRaw)
            || string.IsNullOrWhiteSpace(textRaw.GetString()))
        {
            throw new InvalidOperationException("Gemini returned nothing for this receipt.");
        }

        return ParseReceipt(textRaw.GetString()!);
    }

    private ScannedReceipt ParseReceipt(string text)
    {
        JsonElement json;
        try
        {
            json = JsonDocument.Parse(StripCodeFences(text)).RootElement;
        }
        catch (JsonException)
        {
            throw new InvalidOperationException("Gemini returned text that was not JSON.");
        }

        var serviceCharge = ReadDecimal(json, "serviceCharge");
        var discountPercent = ReadDecimal(json, "discount");

        if (!json.TryGetProperty("items", out var items)
            || items.ValueKind != JsonValueKind.Array)
        {
            throw new InvalidOperationException("Gemini response is missing the items list.");
        }

        var scannedItems = new List<ScannedItem>(items.GetArrayLength());
        foreach (var item in items.EnumerateArray())
        {
            scannedItems.Add(new ScannedItem(
                ReadString(item, "name").Trim(),
                (int)Math.Floor(ReadDecimal(item, "quantity", 1)),
                ReadDecimal(item, "amount"),
                ReadDecimal(item, "discount")));
        }

        return new ScannedReceipt(serviceCharge, discountPercent, scannedItems);
    }

    private decimal ReadDecimal(
        JsonElement obj,
        string property,
        decimal fallback = 0)
    {
        if (obj.TryGetProperty(property, out var value)
            && value.ValueKind == JsonValueKind.Number)
        {
            return value.GetDecimal();
        }
        return fallback;
    }

    private string ReadString(JsonElement obj, string property)
    {
        if (obj.TryGetProperty(property, out var value)
            && value.ValueKind == JsonValueKind.String)
        {
            return value.GetString() ?? string.Empty;
        }
        return string.Empty;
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

    private async Task<string> ToBase64Async(
        Stream stream,
        CancellationToken cancellationToken)
    {
        using var memory = new MemoryStream();
        await stream.CopyToAsync(memory, cancellationToken);
        return Convert.ToBase64String(memory.ToArray());
    }
}