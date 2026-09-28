namespace Kkb.Application.Abstractions;

public sealed class ScanFailedException(
    string message,
    Exception? inner = null,
    string? detail = null)
    : Exception(message, inner)
{
    public string? Detail { get; } = detail;
}
