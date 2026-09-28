using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using Kkb.Api.Endpoints;
using Kkb.Application.Abstractions;
using Kkb.Domain;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using NSubstitute;
using Xunit;

namespace Kkb.Api.IntegrationTests;

[Trait("Category", "Integration")]
public sealed class ScanRateLimitTests
{
    [Fact]
    public async Task Scan_SecondUploadInWindowIsRateLimitedAsync()
    {
        var probe = new RequestBodyProbe();
        var scanner = Substitute.For<IReceiptScanner>();
        scanner
            .ScanAsync(Arg.Any<Image>(), Arg.Any<CancellationToken>())
            .Returns(new Receipt(0, 0, []));
        using var factory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder =>
                builder.ConfigureTestServices(services =>
                {
                    services.RemoveAll<IReceiptScanner>();
                    services.AddSingleton(scanner);
                    services.AddSingleton(probe);
                    services.AddSingleton<IStartupFilter>(
                        new RequestBodyProbeFilter(probe));
                }));
        using var client = factory.CreateClient();

        using var first = await client.PostAsync(
            ScanReceiptEndpoint.Route, ImageContent());
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);

        using var second = await client.PostAsync(
            ScanReceiptEndpoint.Route, ImageContent());
        Assert.Equal(HttpStatusCode.TooManyRequests, second.StatusCode);
        Assert.Equal(
            "application/problem+json",
            second.Content.Headers.ContentType?.MediaType);

        using var problem = JsonDocument.Parse(
            await second.Content.ReadAsStringAsync());
        Assert.Equal(
            "Too many scans. Wait a minute and try again.",
            problem.RootElement.GetProperty("detail").GetString());

        Assert.Equal(2, probe.Reads.Count);
        Assert.True(probe.Reads[0] > 0);
        Assert.Equal(probe.Reads[0], probe.Reads[1]);
    }

    private static MultipartFormDataContent ImageContent()
    {
        var image = new ByteArrayContent([1, 2, 3, 4]);
        image.Headers.ContentType = new MediaTypeHeaderValue("image/jpeg");
        var form = new MultipartFormDataContent();
        form.Add(image, "file", "receipt.jpg");
        return form;
    }

    private sealed class RequestBodyProbe
    {
        private readonly object _gate = new();

        public List<long> Reads { get; } = [];

        public void Record(long bytes)
        {
            lock (_gate)
            {
                Reads.Add(bytes);
            }
        }
    }

    private sealed class RequestBodyProbeFilter(RequestBodyProbe probe)
        : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(
            Action<IApplicationBuilder> next) =>
            app =>
            {
                app.Use(async (context, following) =>
                {
                    var counting = new CountingReadStream(context.Request.Body);
                    context.Request.Body = counting;
                    await following(context);
                    probe.Record(counting.BytesRead);
                });
                next(app);
            };
    }

    private sealed class CountingReadStream(Stream inner) : Stream
    {
        public long BytesRead { get; private set; }

        public override bool CanRead => inner.CanRead;

        public override bool CanSeek => inner.CanSeek;

        public override bool CanWrite => inner.CanWrite;

        public override long Length => inner.Length;

        public override long Position
        {
            get => inner.Position;
            set => inner.Position = value;
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            var read = inner.Read(buffer, offset, count);
            BytesRead += read;
            return read;
        }

        public override async ValueTask<int> ReadAsync(
            Memory<byte> buffer,
            CancellationToken cancellationToken = default)
        {
            var read = await inner.ReadAsync(buffer, cancellationToken);
            BytesRead += read;
            return read;
        }

        public override long Seek(long offset, SeekOrigin origin) =>
            inner.Seek(offset, origin);

        public override void SetLength(long value) =>
            inner.SetLength(value);

        public override void Write(byte[] buffer, int offset, int count) =>
            inner.Write(buffer, offset, count);

        public override void Flush() => inner.Flush();
    }
}
