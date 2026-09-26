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
        var status = StatusCodes.Status500InternalServerError;
        var title = "Unexpected server error";
        if (exception is InvalidOperationException)
        {
            status = StatusCodes.Status502BadGateway;
            title = "Gemini scan failed";
        }

        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = exception.Message,
            },
            cancellationToken);

        return true;
    }
}