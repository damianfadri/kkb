using Kkb.Api.Endpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using Xunit;

namespace Kkb.Api.UnitTests;

public sealed class HealthEndpointTests
{
    [Fact]
    public void Handle_ReportsHealthyWithVersion()
    {
        var endpoint = new HealthEndpoint(new AppVersion());

        var result = endpoint.Handle();

        var ok = Assert.IsType<Ok<HealthResponse>>(result);
        Assert.Equal("healthy", ok.Value!.Status);
        Assert.Matches(@"^\d+\.\d+\.\d+$", ok.Value.Version);
    }
}
