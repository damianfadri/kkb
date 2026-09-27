namespace Kkb.Domain;

public sealed record Receipt(
    decimal ServiceCharge,
    decimal DiscountPercent,
    IReadOnlyList<ReceiptItem> Items);
