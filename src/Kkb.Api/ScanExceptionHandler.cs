using Kkb.Application.Abstractions;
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
        if (exception is ScanFailedException scanFailure)
        {
            await WriteAsync(
                context,
                StatusCodes.Status502BadGateway,
                "Gemini scan failed",
                scanFailure.Message,
                cancellationToken);
            return true;
        }

        await WriteAsync(
            context,
            StatusCodes.Status500InternalServerError,
            "Unexpected server error",
            exception.Message,
            cancellationToken);
        return true;
    }

    private async Task WriteAsync(
        HttpContext context,
        int status,
        string title,
        string detail,
        CancellationToken cancellationToken)
    {
        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = detail,
            },
            cancellationToken);
    }
}
