using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Kkb.Application.Abstractions;
using Kkb.Domain;
using Kkb.Infrastructure.Scanning;
using Microsoft.Extensions.Options;

namespace Kkb.Infrastructure.OpenRouter;

public sealed class OpenRouterScanner(
    HttpClient http,
    IOptions<OpenRouterOptions> options,
    ReceiptJsonParser parser) : IReceiptScanner
{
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

        var imageUrl = await DataUriAsync(image, cancellationToken);
        var body = new
        {
            model = options.Value.Model,
            response_format = new { type = "json_object" },
            messages = new object[]
            {
                new
                {
                    role = "user",
                    content = new object[]
                    {
                        new { type = "text", text = ScanPrompt.Text },
                        new
                        {
                            type = "image_url",
                            image_url = new { url = imageUrl },
                        },
                    },
                },
            },
        };

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"{options.Value.BaseUrl}/chat/completions")
        {
            Content = new StringContent(
                JsonSerializer.Serialize(body, JsonSerializerOptions.Web),
                System.Text.Encoding.UTF8,
                "application/json"),
        };
        request.Headers.Authorization =
            new AuthenticationHeaderValue("Bearer", apiKey);

        var response = await http.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            throw new ScanFailedException(
                ScanMessages.Unavailable,
                detail: $"OpenRouter returned HTTP {(int)response.StatusCode}.");
        }

        var json = await response.Content.ReadFromJsonAsync<OpenRouterResponse>(
            JsonSerializerOptions.Web,
            cancellationToken: cancellationToken);
        var text = json?.Choices?.FirstOrDefault()?.Message?.Content;
        if (string.IsNullOrWhiteSpace(text))
        {
            throw new ScanFailedException(
                ScanMessages.Unavailable,
                detail: "OpenRouter returned an empty response.");
        }

        return parser.ParseReceipt(text);
    }

    private async Task<string> DataUriAsync(
        Image image,
        CancellationToken cancellationToken)
    {
        var data = await image.Content.ToBase64Async(cancellationToken);
        return $"data:{image.ContentType};base64,{data}";
    }

    private sealed record OpenRouterResponse(
        IReadOnlyList<OpenRouterChoice>? Choices);

    private sealed record OpenRouterChoice(
        OpenRouterMessage? Message);

    private sealed record OpenRouterMessage(
        string? Content);
}
