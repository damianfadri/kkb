using System.Net;
using System.Text.Json;
using Kkb.Application.Abstractions;
using Kkb.Domain;
using Kkb.Infrastructure.OpenRouter;
using Kkb.Infrastructure.Scanning;
using Microsoft.Extensions.Options;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class OpenRouterScannerTests
{
    [Fact]
    public async Task ScanAsync_NormalizesReceiptAsync()
    {
        var scanner = Scanner(JsonResponse(
            """{"serviceCharge":15.5,"discount":5,"items":[{"name":"  Fries  ","quantity":2.7,"amount":120.5,"discount":10}]}"""));

        var receipt = await scanner.ScanAsync(
            new Image(new MemoryStream([1, 2]), "image/png"),
            CancellationToken.None);

        Assert.Equal(15.5m, receipt.ServiceCharge);
        Assert.Equal(5m, receipt.DiscountPercent);
        Assert.Equal(
            new[] { new ReceiptItem("Fries", 2, 120.5m, 10m) },
            receipt.Items);
    }

    [Fact]
    public async Task ScanAsync_StripsCodeFencesAsync()
    {
        var scanner = Scanner(JsonResponse(
            """
            ```json
            {"items":[{"name":"Fries","quantity":1,"amount":100}]}
            ```
            """));

        var receipt = await scanner.ScanAsync(
            new Image(new MemoryStream([1]), "image/png"),
            CancellationToken.None);

        Assert.Equal(
            new[] { new ReceiptItem("Fries", 1, 100m, 0m) },
            receipt.Items);
    }

    [Fact]
    public async Task ScanAsync_ThrowsWhenNotAReceiptAsync()
    {
        var scanner = Scanner(JsonResponse("""{"items":[]}"""));

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => scanner.ScanAsync(
                new Image(new MemoryStream([1]), "image/png"),
                CancellationToken.None));

        Assert.Contains("receipt", failure.Message);
    }

    [Fact]
    public async Task ScanAsync_SendsImageAsDataUriAsync()
    {
        var handler = new FakeHandler(JsonResponse(
            """{"items":[{"name":"x","quantity":1,"amount":1}]}"""));
        var options = Options.Create(new OpenRouterOptions { ApiKey = "key" });
        var scanner = new OpenRouterScanner(
            new HttpClient(handler),
            options,
            new ReceiptJsonParser());
        var bytes = new byte[] { 9, 8, 7 };

        await scanner.ScanAsync(
            new Image(new MemoryStream(bytes), "image/png"),
            CancellationToken.None);

        Assert.Equal("Bearer key", handler.Authorization);
        var body = JsonDocument.Parse(handler.RequestBody).RootElement;
        Assert.Equal("openrouter/free", body.GetProperty("model").GetString());
        Assert.Equal(
            "json_object",
            body.GetProperty("response_format").GetProperty("type").GetString());
        var content = body.GetProperty("messages")[0].GetProperty("content");
        Assert.False(string.IsNullOrWhiteSpace(
            content[0].GetProperty("text").GetString()));
        Assert.Equal(
            $"data:image/png;base64,{Convert.ToBase64String(bytes)}",
            content[1].GetProperty("image_url").GetProperty("url").GetString());
    }

    [Fact]
    public async Task ScanAsync_ThrowsWithoutApiKeyAsync()
    {
        var handler = new FakeHandler(JsonResponse("""{"items":[]}"""));
        var options = Options.Create(new OpenRouterOptions());
        var scanner = new OpenRouterScanner(
            new HttpClient(handler),
            options,
            new ReceiptJsonParser());

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => scanner.ScanAsync(
                new Image(new MemoryStream([1]), "image/png"),
                CancellationToken.None));
    }

    [Fact]
    public async Task ScanAsync_ThrowsOnHttpErrorAsync()
    {
        var scanner = Scanner(
            new HttpResponseMessage(HttpStatusCode.TooManyRequests));

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => scanner.ScanAsync(
                new Image(new MemoryStream([1]), "image/png"),
                CancellationToken.None));

        Assert.Equal(ScanMessages.Unavailable, failure.Message);
        Assert.Contains("429", failure.Detail!);
    }

    [Fact]
    public async Task ScanAsync_ThrowsOnEmptyResponseAsync()
    {
        var scanner = Scanner(JsonResponse(null));

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => scanner.ScanAsync(
                new Image(new MemoryStream([1]), "image/png"),
                CancellationToken.None));

        Assert.Equal(ScanMessages.Unavailable, failure.Message);
        Assert.Contains("empty", failure.Detail!);
    }

    [Fact]
    public async Task ScanAsync_ThrowsOnNonJsonAsync()
    {
        var scanner = Scanner(JsonResponse("hello"));

        var failure = await Assert.ThrowsAsync<ScanFailedException>(
            () => scanner.ScanAsync(
                new Image(new MemoryStream([1]), "image/png"),
                CancellationToken.None));

        Assert.IsType<JsonException>(failure.InnerException);
    }

    private static OpenRouterScanner Scanner(HttpResponseMessage response)
    {
        var options = Options.Create(new OpenRouterOptions { ApiKey = "key" });
        return new OpenRouterScanner(
            new HttpClient(new FakeHandler(response)),
            options,
            new ReceiptJsonParser());
    }

    private static HttpResponseMessage JsonResponse(string? content)
    {
        var envelope = JsonSerializer.Serialize(
            new { choices = new[] { new { message = new { content } } } },
            JsonSerializerOptions.Web);
        return new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(envelope),
        };
    }

    private sealed class FakeHandler(HttpResponseMessage response) : HttpMessageHandler
    {
        public string RequestBody { get; private set; } = string.Empty;

        public string Authorization { get; private set; } = string.Empty;

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            Authorization = request.Headers.Authorization?.ToString() ?? string.Empty;
            return response;
        }
    }
}
