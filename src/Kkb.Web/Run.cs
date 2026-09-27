using System;
using System.Diagnostics;
using System.IO;

internal sealed class Run
{
    private static int Main()
    {
        return new Run().Execute();
    }

    private int Execute()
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
