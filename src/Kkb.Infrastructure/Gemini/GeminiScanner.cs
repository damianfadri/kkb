using System.Net.Http.Json;
using System.Text.Json;
using Kkb.Application.Abstractions;
using Kkb.Domain;
using Kkb.Infrastructure.Scanning;
using Microsoft.Extensions.Options;

namespace Kkb.Infrastructure.Gemini;

public sealed class GeminiScanner(
    HttpClient http,
    IOptions<GeminiOptions> options,
    ReceiptJsonParser parser) : IReceiptScanner
{
    private const string BaseUrl = "https://generativelanguage.googleapis.com";

    public async Task<Receipt> ScanAsync(
        Image image,
        CancellationToken cancellationToken)
    {
        var apiKey = options.Value.ApiKey;
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException(
                "The receipt scanner is not configured.");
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
                        new { text = ScanPrompt.Text },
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
                ScanMessages.Unavailable,
                detail: $"Gemini returned HTTP {(int)response.StatusCode}.");
        }

        var json = await response.Content.ReadFromJsonAsync<GeminiResponse>(
            JsonSerializerOptions.Web,
            cancellationToken: cancellationToken);
        var text = json?.Candidates?.FirstOrDefault()?.Content?.Parts
            ?.FirstOrDefault()?.Text;
        if (string.IsNullOrWhiteSpace(text))
        {
            throw new ScanFailedException(
                ScanMessages.Unavailable,
                detail: "Gemini returned an empty response.");
        }

        return parser.ParseReceipt(text);
    }

    private sealed record GeminiResponse(
        IReadOnlyList<GeminiCandidate>? Candidates);

    private sealed record GeminiCandidate(
        GeminiContent? Content);

    private sealed record GeminiContent(
        IReadOnlyList<GeminiPart>? Parts);

    private sealed record GeminiPart(
        string? Text);
}
