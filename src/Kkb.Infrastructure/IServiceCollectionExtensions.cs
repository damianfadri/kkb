using Kkb.Application.Abstractions;
using Kkb.Infrastructure.Gemini;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Kkb.Infrastructure;

public static class IServiceCollectionExtensions
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.Configure<GeminiOptions>(
            configuration.GetSection(GeminiOptions.SectionName));
        services.AddHttpClient<IReceiptScanner, GeminiScanner>();
        services.Decorate<IReceiptScanner, ReceiptImageDownscaler>();
        return services;
    }
}
