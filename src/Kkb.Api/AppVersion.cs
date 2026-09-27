using System.Reflection;

namespace Kkb.Api;

public sealed class AppVersion
{
    public AppVersion()
    {
        var assembly = typeof(AppVersion).Assembly;
        var informational = assembly
            .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?
            .InformationalVersion;
        Value = Simplify(informational) ?? "0.0.0";
    }

    public string Value { get; }

    private string? Simplify(string? version)
    {
        if (string.IsNullOrWhiteSpace(version))
        {
            return null;
        }

        var end = version.IndexOfAny(['-', '+']);
        if (end < 0)
        {
            return version;
        }

        return version[..end];
    }
}
