namespace Kkb.Api.Endpoints;

public sealed class HealthEndpoint(AppVersion version)
{
    public const string Route = "/api/health";

    public IResult Handle() =>
        Results.Ok(new HealthResponse("healthy", version.Value));
}
