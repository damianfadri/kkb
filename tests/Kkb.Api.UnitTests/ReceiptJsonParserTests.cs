using Kkb.Application.Abstractions;
using Kkb.Domain;
using Kkb.Infrastructure.Scanning;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class ReceiptJsonParserTests
{
    [Fact]
    public void ParseReceipt_ReadsPlainJson()
    {
        var parser = new ReceiptJsonParser();

        var receipt = parser.ParseReceipt(
            """{"items":[{"name":"Fries","quantity":1,"amount":100}]}""");

        Assert.Equal(
            new[] { new ReceiptItem("Fries", 1, 100m, 0m) },
            receipt.Items);
    }

    [Fact]
    public void ParseReceipt_ReadsFencedJson()
    {
        var parser = new ReceiptJsonParser();

        var receipt = parser.ParseReceipt(
            """
            ```json
            {"items":[{"name":"Fries","quantity":1,"amount":100}]}
            ```
            """);

        Assert.Single(receipt.Items);
    }

    [Fact]
    public void ParseReceipt_ReadsJsonWrappedInProse()
    {
        var parser = new ReceiptJsonParser();

        var receipt = parser.ParseReceipt(
            """
            Here is the receipt:
            {"items":[{"name":"Fries","quantity":1,"amount":100}]}
            Let me know if you need more.
            """);

        Assert.Equal("Fries", receipt.Items[0].Name);
    }

    [Fact]
    public void ParseReceipt_ThrowsOnNonJson()
    {
        var parser = new ReceiptJsonParser();

        var failure = Assert.Throws<ScanFailedException>(
            () => parser.ParseReceipt("hello"));

        Assert.IsType<System.Text.Json.JsonException>(
            failure.InnerException);
    }
}
