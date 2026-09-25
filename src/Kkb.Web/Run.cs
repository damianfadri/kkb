using System;
using System.Diagnostics;
using System.IO;

internal static class Run
{
    private static int Main()
    {
        var projectDir = Path.GetFullPath(
            Path.Combine(AppContext.BaseDirectory, "..", "..", ".."));
        using var process = Process.Start(new ProcessStartInfo("npm", "run dev")
        {
            WorkingDirectory = projectDir,
            UseShellExecute = true,
        });
        if (process is null)
        {
            return 1;
        }
        process.WaitForExit();
        return process.ExitCode;
    }
}