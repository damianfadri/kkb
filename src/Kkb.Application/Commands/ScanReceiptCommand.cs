using Kkb.Domain;

namespace Kkb.Application.Commands;

public sealed record ScanReceiptCommand(Stream Image, string ContentType);