namespace Kkb.Domain;

public sealed record ReceiptItem(string Name, int Quantity, decimal Amount, decimal DiscountPercent);
