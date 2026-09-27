namespace Kkb.Domain;

public sealed record ReceiptItem(string Name, int Quantity, decimal Amount, decimal DiscountPercent);

public sealed record Receipt(
    decimal ServiceCharge,
    decimal DiscountPercent,
    IReadOnlyList<ReceiptItem> Items);
