# KKB

An ASP.NET Core API and a React single-page app. Upload a receipt photo, get back exploded
line items and the service charge. The API forwards the image to a configured AI provider
(Gemini or OpenRouter) and returns the scan as JSON. All arithmetic — VAT, rate, per-line
shares, reconciliation — lives in the browser.

This file is conventions only — how to write code here. How the system works and why lives
in [docs/](docs/README.md). Read it before changing what the app computes.

## Docs

[docs/frontend.md](docs/frontend.md) — the SPA, its screens, scanning, running.
[docs/backend.md](docs/backend.md) — the API, the CQRS layout, endpoints, config.
[docs/billing.md](docs/billing.md) — VAT-inclusive prices, service charge, rate derivation.
[docs/apportionment.md](docs/apportionment.md) — getting VAT and service charge onto each line.
[docs/versioning.md](docs/versioning.md) — how the version is derived and when to bump it.
[docs/tasks/](docs/tasks/) — open tasks, including a free line's service charge share.

Keep them current. A change to business rules or calculation lands in `docs/`, not here
and not in a code comment.

## Commands

API, from the repo root:

    dotnet run --project src/Kkb.Api    # http://localhost:5174

Both at once:

    dotnet build Kkb.slnx   # builds the API and runs npm run build for the SPA
    dotnet restore Kkb.slnx # restores NuGet packages and, when node_modules is
                            # missing, runs npm ci for the SPA

SPA, from `src/Kkb.Web`, or the equivalent from the repo root:

    dotnet run --project src/Kkb.Web  # same as npm run dev
    npm run dev       # hot reload, http://localhost:5173, proxies /api to the API
    npm run build     # type-check (tsc -b) and emit the SPA to dist/
    npm run preview   # serve the built SPA
    npm test          # run the SPA suite (vitest)

Start the API first, then `npm run dev`. A running API also serves the built SPA at
`http://localhost:5174`.

Provider keys live on the API: `Gemini__ApiKey` or `OpenRouter__ApiKey` env vars in
production, user-secrets in dev. A provider registers only when its key is set. See
docs/backend.md.

## Writing Style

Applies to docs, commit messages, and chat responses. Not to code — code carries no
comments at all.

Use terse, simple technical English.
Short sentences. One idea each.
Plain words. "Use", not "utilize".
State facts. Drop hedging and filler.
Explain why. The code already shows what.
No marketing tone.

## Structure

- `src/Kkb.Api/` — ASP.NET Core minimal-API host. `POST /api/receipts/scan` receives the
  image and returns the scan; `GET /api/health` reports the version. Wires the command
  handler and the configured scanners via DI.
- `src/Kkb.Application/` — CQRS. `ScanReceiptCommand` + handler behind the
  `ICommandHandler` abstraction, the `IReceiptScanner` port, DI registration. The
  handler tries each registered scanner in order and returns the first success.
- `src/Kkb.Domain/` — the scanned-receipt model `{ serviceCharge, discountPercent, items }`;
  every `discountPercent` is a percentage.
- `src/Kkb.Infrastructure/` — `GeminiScanner` and `OpenRouterScanner`, the only code that
  talks to a provider. Each sends the image, parses the response, and throws
  `ScanFailedException` with a reason a diner can read. `ReceiptJsonParser` and
  `ScanPrompt` hold the parsing and the prompt both share.
- `src/Kkb.Web/` — the React SPA. A `Kkb.Web.csproj` wrapper puts it in the solution and
  runs `npm run build` on `dotnet build`; Vite is the real build. `src/api.ts` is the only
  browser network code; it posts the image to the API.
- `src/constants.ts` — the configurable business numbers: `VAT_RATE`, rounding scales,
  drift tolerance, the `Drift` line name. Change a rate here; nothing else should have to
  move.
- `src/calc.ts` — the arithmetic. `explode` turns a quantity into one row per unit;
  `processReceipt` derives VAT, rate, per-line shares, totals, and closes drift.
  `applyItemEdit` recomputes a receipt after a line cell is edited.
- `src/store.ts` — the receipt document in one Zustand store: receipt, title, users,
  ownerOf. Mutations persist to `localStorage` through `cache.ts`. Components subscribe
  directly; no prop drilling for document state.
- `src/components/` — presentational React. Renders, never computes business totals.
- `version.json`, `Directory.Build.props` — the git-derived version. See
  [docs/versioning.md](docs/versioning.md).

## Arithmetic rules

The app never rounds except in `calc.ts`, at the boundary before display. Nothing rounds
to a scale it does not own.

Never take as input what the app can compute from what it already has. A receipt cannot
contradict its own lines.

Money that splits must reconcile. Shares add back up to the charge, or diners' totals will
not match the paper. Unrounded that is free; the `Drift` line in `calc.ts` is what buys it
back once the display rounds.

All per-line money derives from the constants in `constants.ts`. Do not hard-code 0.12 or
the drift tolerance inline.

## Types

One file, `src/types.ts`: `ScannedReceipt` (raw from the API), `ComputedReceipt` (what the
UI renders). Components take `ComputedReceipt`, never the raw scan.

## Error Handling

Let errors propagate. A rejected scan surfaces as a message on the upload screen.
`api.ts` throws plain `Error`s with a reason a diner can read. On the API, scan failures
become a `502` problem response whose `detail` the SPA shows.

## Code Style

Code style lives in [CONVENTIONS.md](CONVENTIONS.md). Follow it for all generated code.
If a task needs a break from it, ask first.

- Prefer small named functions over nested clutter. Pure functions for arithmetic.
- Split lines when they go beyond 80 characters.

## Versioning

The version is `major.minor.release`. Every push to `main` raises `release` on its own, so a
bug fix or small feature needs no manual bump. NBGV computes `release` from the git history.

Bump `major` or `minor` by hand in `version.json` for a notable change, and leave `release`
alone:

- `minor` — something important was added and users should upgrade now.
- `major` — the app is effectively new, so older saved receipts may not load.

Editing `version.json` resets `release`, which then rises again with each push. See
[docs/versioning.md](docs/versioning.md).

## Git

Squash merge only.
Conventional commits: feat:, fix:, chore:, docs:.
Branch format: type/short-description, e.g. feat/receipt-ocr.
