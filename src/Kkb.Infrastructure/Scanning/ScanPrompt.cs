namespace Kkb.Infrastructure.Scanning;

public static class ScanPrompt
{
    public const string Text =
        """
        Analyze this receipt image. Extract every line item and the service charge.

        Return ONLY a JSON object with this exact structure, no extra text:
        {
          "items": [
            { "name": "Item Name", "quantity": 1, "amount": 0.00, "discount": 0 }
          ],
          "discount": 0,
          "serviceCharge": 0.00
        }

        Rules:
        - "amount" is the VAT-inclusive total for the line (qty × unit price as printed on the receipt).
        - "discount" is a percentage off the line's VAT-inclusive amount (20 means 20%, 0 means none). If the receipt prints the discount as a peso amount, convert it to the percentage of that line's "amount".
        - If a single discount percentage applies to the whole bill, set the top-level "discount" to it and leave every line's "discount" at 0.
        - "quantity" is the count of that item.
        - "serviceCharge" is the total service charge shown on the receipt.
        - If no service charge is shown, use 0.
        - If the image is not a receipt, return an empty "items" list.
        - Return ONLY the JSON object, no markdown formatting.
        """;
}
