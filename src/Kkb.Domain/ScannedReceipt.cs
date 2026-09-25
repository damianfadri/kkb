namespace Kkb.Domain;

public sealed record ScannedItem(string Name, int Quantity, decimal Amount, decimal DiscountPercent);

public sealed record ScannedReceipt(
    decimal ServiceCharge,
    decimal DiscountPercent,
    IReadOnlyList<ScannedItem> Items);