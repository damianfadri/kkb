namespace Kkb.Api;

public sealed class RateLimitSettings
{
    public const string SectionName = "RateLimit";
    public const string PolicyName = "scan";

    public WindowLimit PerIp { get; set; } = new() { PermitLimit = 1, WindowSeconds = 60 };
    public WindowLimit Global { get; set; } = new() { PermitLimit = 20, WindowSeconds = 60 };
}

public sealed class WindowLimit
{
    public int PermitLimit { get; set; }
    public int WindowSeconds { get; set; }
}
