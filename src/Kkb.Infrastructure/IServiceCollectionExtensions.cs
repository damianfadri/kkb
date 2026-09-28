using Kkb.Application.Abstractions;
using Kkb.Infrastructure.Gemini;
using Kkb.Infrastructure.OpenRouter;
using Kkb.Infrastructure.Scanning;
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
        services.Configure<OpenRouterOptions>(
            configuration.GetSection(OpenRouterOptions.SectionName));
        services.AddSingleton<ReceiptJsonParser>();

        var geminiKey = configuration
            .GetSection(GeminiOptions.SectionName)
            .Get<GeminiOptions>()
            ?.ApiKey;
        if (!string.IsNullOrWhiteSpace(geminiKey))
        {
            services.AddHttpClient<GeminiScanner>();
            services.AddTransient<IReceiptScanner>(provider =>
                new ReceiptImageDownscaler(
                    provider.GetRequiredService<GeminiScanner>()));
        }

        var openRouterKey = configuration
            .GetSection(OpenRouterOptions.SectionName)
            .Get<OpenRouterOptions>()
            ?.ApiKey;
        if (!string.IsNullOrWhiteSpace(openRouterKey))
        {
            services.AddHttpClient<OpenRouterScanner>();
            services.AddTransient<IReceiptScanner>(provider =>
                new ReceiptImageDownscaler(
                    provider.GetRequiredService<OpenRouterScanner>()));
        }

        return services;
    }
}
