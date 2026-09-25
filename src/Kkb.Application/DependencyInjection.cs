using Kkb.Application.Abstractions;
using Kkb.Application.Commands;
using Kkb.Domain;
using Microsoft.Extensions.DependencyInjection;

namespace Kkb.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<
            ICommandHandler<ScanReceiptCommand, ScannedReceipt>,
            ScanReceiptCommandHandler>();
        return services;
    }
}