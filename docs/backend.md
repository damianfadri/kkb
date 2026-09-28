# Backend

`Kkb.Api` is an ASP.NET Core minimal-API host. It does two things: accept a receipt image and
return the scan as JSON, and report the running version. All arithmetic stays in the browser.
There is no database.

The scan call is a CQRS command. `POST /api/receipts/scan` is the command's only
transport. Application, Infrastructure, and Domain are separate class libraries so the
business orchestration never imports HTTP or provider specifics.

## Layout

- `src/Kkb.Domain/` — the scan model: `ScannedReceipt` (`serviceCharge`,
  `discountPercent`, `items`). No dependencies.
- `src/Kkb.Application/` — `ScanReceiptCommand` + handler. The handler is the CQRS
  seam: it tries each `IReceiptScanner` in order and returns the first `ScannedReceipt`.
  A logging decorator wraps it and logs each failure before rethrowing. Registers
  itself behind the `ICommandHandler` abstraction. Depends only on Domain and
  `Microsoft.Extensions.DependencyInjection.Abstractions`.
- `src/Kkb.Infrastructure/` — `GeminiScanner` and `OpenRouterScanner`, the only code
  that talks to a provider. Each sends the image and parses the reply into a
  `ScanFailedException`: its `Message` is a provider-neutral sentence a diner can read,
  its `Detail` carries the provider-specific fault for the log. A missing API key
  throws `InvalidOperationException` instead; that is a server fault, not a scan fault.
  Each reads its own config section and registers itself as a typed `HttpClient`, but
  only when its key is set. `ScanMessages` holds the shared diner copy, so both
  scanners read the same. `ReceiptJsonParser` and `ScanPrompt` hold the parsing and the
  prompt both share. `ReceiptImageDownscaler` shrinks the image before each attempt.
- `src/Kkb.Api/` — the host. `Program.cs` wires the layers, maps the endpoint, enforces the
  upload contract, maps the health endpoint, and serves the built SPA. `ScanExceptionHandler`
  turns a `ScanFailedException` into a `502` problem response; anything else stays `500`.
  It only maps. Logging lives in the decorator.

## Endpoint

`POST /api/receipts/scan`, multipart/form-data with one part named `file`.

The server enforces the upload contract before any Gemini call:

- Body cap: 12 MB on Kestrel, 10 MB per image.
- Content type must be JPG, PNG, WebP, or HEIC/HEIF (`image/heic-*` included).
  Anything else is `415`; an oversized image is `413`.
- `RateLimit:PerIp:PermitLimit` scans (default 1) per `RateLimit:PerIp:WindowSeconds`
  (default 60) per client IP; `RateLimit:Global:PermitLimit` scans (default 20) per
  window overall. The next request is `429` with a diner-readable `detail`. Uses the
  built-in fixed-window limiter, chained per IP and globally; the SPA shows the message
  like any other scan failure. The rejection drains the request body before responding.
  Kestrel resets the connection if it writes a response while an upload is still inbound,
  which the browser reports as a network error instead of the `429`; draining avoids it.

A healthy scan returns `200` and the `ScannedReceipt` JSON — the same shape the SPA already
consumes, so `types.ts` and `calc.ts` did not change. Field names are camelCase, matching
the TypeScript types.

Upstream scan failures are `502` problem responses. The `detail` is written for a
diner and never names the provider: a transient failure asks them to try again, an
unreadable reply asks for a clearer photo, and an empty items list says the image does
not look like a receipt. The provider fault — the HTTP status, an empty reply, the
parse error — rides on `ScanFailedException.Detail` and goes to the log, not the
response. When every configured scanner fails, the handler joins their diner messages,
de-duplicated, and joins their details the same way. A missing key and other server
faults stay `500`. The SPA reads `detail` and shows it on the upload screen.

## Health

`GET /api/health` returns `200` and `{ "status": "healthy", "version": "1.0.x" }`. It reports
the version stamped into the assembly, with no database or dependency checks. It is not rate
limited. See [versioning.md](versioning.md).

## CQRS

One command, one handler, one port, several providers. The endpoint calls
`ScanReceiptCommandHandler` through the `ICommandHandler` abstraction; the handler
tries each registered `IReceiptScanner` in turn and returns the first receipt. A
provider that cannot read the image throws `ScanFailedException`; the handler moves to
the next one. If all fail, it throws one `ScanFailedException` whose message joins their
diner messages, de-duplicated, and whose detail joins their provider faults. DI
registers Gemini first, then OpenRouter, so Gemini stays primary when both keys are set.

Each scanner does its provider call and hands the reply to `ReceiptJsonParser`, which
normalizes provider shapes into what the SPA types declare: top-level `discount` and
per-line `discount` (percentages) become `discountPercent`, missing numbers become 0
(quantity defaults to 1), and names are trimmed. It deserializes with `JsonSerializer`
into narrow DTOs; extracting the JSON object from any surrounding prose stays manual.

This split exists so an adapter can change (model, provider) without touching the
command or the HTTP layer. No MediatR: one command and one handler need no broker.

## Config

The `Gemini` section of `appsettings.json`:

    Gemini:Model    # default gemini-3.5-flash
    Gemini:ApiKey   # set to register the Gemini scanner

The `OpenRouter` section:

    OpenRouter:BaseUrl  # default https://openrouter.ai/api/v1
    OpenRouter:Model    # default openrouter/free, a router over free vision models
    OpenRouter:ApiKey   # set to register the OpenRouter scanner

A scanner registers only when its `ApiKey` is non-empty. With both set, the handler tries
Gemini first, then OpenRouter. With neither, the scan endpoint returns `500` and says no
scanner is configured.

`RateLimit` (defaults shown, overridable in appsettings or env):

    RateLimit:PerIp:PermitLimit    # 1 scan per IP per window
    RateLimit:PerIp:WindowSeconds  # 60
    RateLimit:Global:PermitLimit   # 20 scans overall per window
    RateLimit:Global:WindowSeconds # 60

Keys are empty in the repo. Set them out of band:
`dotnet user-secrets set "OpenRouter:ApiKey" "<key>"` from `src/Kkb.Api`, or the
`OpenRouter__ApiKey` environment variable (double underscore is the flat-key config
mapping). Keys never appear in a client bundle.

## Serving the SPA

In dev, Vite proxies `/api` to port 5174, so the SPA talks same-origin. No CORS anywhere.

When `npm run build` has produced `src/Kkb.Web/dist`, a running API also serves the SPA.
`Program.cs` looks for `index.html` under the content root's `wwwroot`, else at the sibling
`Kkb.Web/dist`, and maps every non-`/api` path to it. Bookmarks like `/receipt/<id>`
resolve client-side. `dotnet publish` copies `dist` into the publish output's `wwwroot`.

## Running

    dotnet run --project src/Kkb.Api

Listens on http://localhost:5174 (from `Urls` in appsettings and launchSettings).

`Kkb.slnx` holds the source and test projects. `dotnet build Kkb.slnx` builds the
API and runs `npm run build` for the SPA, so `dist` is always fresh for the API to serve.
`Kkb.Api` references `Kkb.Web`, so publishing the API builds the SPA first.

## Tests

`tests/Kkb.Api.UnitTests` covers the layers with substitutes. `tests/Kkb.Api.IntegrationTests`
boots `Program` through `WebApplicationFactory`, stubs the scanner, and drives the real
pipeline; its tests carry the `Integration` category. `GeminiScannerTests` and
`OpenRouterScannerTests` are live there: they call the provider with the configured key and
scan `receipt.png`. A test returns without scanning when its provider's key is unset. Live
results are non-deterministic, so a provider outage fails the test. PR checks run
`dotnet test Kkb.slnx --filter "Category!=Integration"`, so the integration suite runs only
when invoked directly.