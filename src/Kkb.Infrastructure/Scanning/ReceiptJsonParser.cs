using System.Text.Json;
using Kkb.Application.Abstractions;
using Kkb.Domain;

namespace Kkb.Infrastructure.Scanning;

public sealed class ReceiptJsonParser
{
    public Receipt ParseReceipt(string text)
    {
        ReceiptDto? receipt;
        try
        {
            receipt = JsonSerializer.Deserialize<ReceiptDto>(
                ExtractJson(text),
                JsonSerializerOptions.Web);
        }
        catch (JsonException jsonException)
        {
            throw new ScanFailedException(
                ScanMessages.Unreadable,
                jsonException,
                "The scan response was not valid JSON.");
        }

        var items = receipt?.Items;
        if (items is null)
        {
            throw new ScanFailedException(
                ScanMessages.Unreadable,
                detail: "The scan response had no items list.");
        }

        if (items.Count == 0)
        {
            throw new ScanFailedException(
                ScanMessages.NotAReceipt,
                detail: "The scan response had an empty items list.");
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

    private string ExtractJson(string text)
    {
        var start = text.IndexOf('{');
        var end = text.LastIndexOf('}');
        if (start < 0 || end < start)
        {
            return text.Trim();
        }

        return text.Substring(start, end - start + 1);
    }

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
