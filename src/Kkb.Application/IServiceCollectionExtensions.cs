using Kkb.Application.Abstractions;
using Kkb.Application.Commands;
using Kkb.Domain;
using Microsoft.Extensions.DependencyInjection;

namespace Kkb.Application;

public static class IServiceCollectionExtensions
{
    public static IServiceCollection AddApplication(
        this IServiceCollection services)
    {
        services.AddScoped<
            ICommandHandler<ScanReceiptCommand, Receipt>,
            ScanReceiptCommandHandler>();
        services.Decorate<
            ICommandHandler<ScanReceiptCommand, Receipt>,
            ScanReceiptCommandHandlerLogger>();
        return services;
    }
}
