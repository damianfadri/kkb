using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Kkb.Api;

public sealed class ScanExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var isScanFailure = exception is InvalidOperationException;
        var status = isScanFailure
            ? StatusCodes.Status502BadGateway
            : StatusCodes.Status500InternalServerError;

        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = status,
                Title = isScanFailure ? "Gemini scan failed" : "Unexpected server error",
                Detail = exception.Message,
            },
            cancellationToken);

        return true;
    }
}