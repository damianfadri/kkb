using System.Net;
using System.Text.Json;
using Kkb.Application.Abstractions;
using Kkb.Domain;
using Kkb.Infrastructure.Gemini;
using Kkb.Infrastructure.Scanning;
using Microsoft.Extensions.Options;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class GeminiScannerTests
{
    [Fact]
    public async Task ScanAsync_NormalizesReceiptAsync()
    {
        var scanner = Scanner(JsonResponse(
            """{"serviceCharge":15.5,"discount":5,"items":[{"name":"  Fries  ","quantity":2.7,"amount":120.5,"discount":10},{"name":null,"quantity":null,"amount":null,"discount":null}]}"""));

        var receipt = await scanner.ScanAsync(
            new Image(new MemoryStream([1, 2]), "image/png"),
            CancellationToken.None);

        Assert.Equal(15.5m, receipt.ServiceCharge);
        Assert.Equal(5m, receipt.DiscountPercent);
        Assert.Equal(
            new[]
            {
                new ReceiptItem("Fries", 2, 120.5m, 10m),
                new ReceiptItem(string.Empty, 1, 0m, 0m),
            },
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

        Assert.Equal(0m, receipt.ServiceCharge);
        Assert.Equal(0m, receipt.DiscountPercent);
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
    public async Task ScanAsync_SendsImageBytesAsync()
    {
        var handler = new FakeHandler(JsonResponse(
            """{"items":[{"name":"x","quantity":1,"amount":1}]}"""));
        var options = Options.Create(new GeminiOptions { ApiKey = "key" });
        var scanner = new GeminiScanner(
            new HttpClient(handler),
            options,
            new ReceiptJsonParser());
        var bytes = new byte[] { 9, 8, 7 };

        await scanner.ScanAsync(
            new Image(new MemoryStream(bytes), "image/png"),
            CancellationToken.None);

        var body = JsonDocument.Parse(handler.RequestBody).RootElement;
        var inline = body
            .GetProperty("contents")[0]
            .GetProperty("parts")[0]
            .GetProperty("inlineData");
        Assert.Equal("image/png", inline.GetProperty("mimeType").GetString());
        Assert.Equal(bytes, Convert.FromBase64String(inline.GetProperty("data").GetString()!));
    }

    [Fact]
    public async Task ScanAsync_ThrowsWithoutApiKeyAsync()
    {
        var handler = new FakeHandler(JsonResponse("""{"items":[]}"""));
        var options = Options.Create(new GeminiOptions());
        var scanner = new GeminiScanner(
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
        var scanner = Scanner(new HttpResponseMessage(HttpStatusCode.TooManyRequests));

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
        var scanner = Scanner(JsonResponse(string.Empty));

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

    [Fact]
    public async Task ScanAsync_ThrowsWithoutItemsAsync()
    {
        var scanner = Scanner(JsonResponse("""{"serviceCharge":1}"""));

        await Assert.ThrowsAsync<ScanFailedException>(
            () => scanner.ScanAsync(
                new Image(new MemoryStream([1]), "image/png"),
                CancellationToken.None));
    }

    private static GeminiScanner Scanner(HttpResponseMessage response)
    {
        var options = Options.Create(new GeminiOptions { ApiKey = "key" });
        return new GeminiScanner(
            new HttpClient(new FakeHandler(response)),
            options,
            new ReceiptJsonParser());
    }

    private static HttpResponseMessage JsonResponse(string text)
    {
        var envelope = JsonSerializer.Serialize(
            new { candidates = new[] { new { content = new { parts = new[] { new { text } } } } } },
            JsonSerializerOptions.Web);
        return new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StringContent(envelope),
        };
    }

    private sealed class FakeHandler(HttpResponseMessage response) : HttpMessageHandler
    {
        public string RequestBody { get; private set; } = string.Empty;

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            return response;
        }
    }
}
