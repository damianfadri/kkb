namespace Kkb.Application.Abstractions;

public sealed class ScanFailedException(
    string message,
    Exception? inner = null)
    : Exception(message, inner)
{
}
