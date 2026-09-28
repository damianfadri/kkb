namespace Kkb.Infrastructure.Scanning;

public static class ScanMessages
{
    public const string Unavailable =
        "We could not scan this receipt right now. Please try again.";

    public const string Unreadable =
        "We could not read this receipt. Try a clearer photo.";

    public const string NotAReceipt =
        "This image does not look like a receipt.";
}
