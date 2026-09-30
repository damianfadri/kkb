# Frontend

`Kkb.Web` is a single React single-page app, built and served by Vite. A receipt photo goes
to the backend API, which forwards it to Gemini and returns the scan. All arithmetic
happens here.

The vitest suite lives at `tests/Kkb.Web.Tests` in the repo root, next to the xunit projects
`tests/Kkb.Api.UnitTests` and `tests/Kkb.Api.IntegrationTests`; a wrapper
`Kkb.Web.Tests.csproj` puts it in the solution. It runs from the
web app folder with `npm test`. npm installs into a single hoisted `node_modules` at the repo
root (workspace root `package.json`), so both the web app and the test suite resolve
dependencies from it. Imports reaching across folders use the
`@src` alias for `src/`; sibling imports stay relative.

## Layout

The app lives at `src/Kkb.Web`: `package.json`, `vite.config.ts`, `index.html`, and the
React sources under `src/`.

- `src/api.ts` — the only browser network code. Posts the image to
  `POST /api/receipts/scan` and returns the `ScannedReceipt` the API parsed.
- `src/constants.ts` — the configured business numbers: `VAT_RATE`, rounding scales,
  drift tolerance, the `Drift` line name.
- `src/calc.ts` — `explode` turns a scanned line of quantity N into N rows of
  `amount / N`; `processReceipt` then computes per-line VAT, service charge rate, per-line
  share, and totals, and closes the centavo drift. See [apportionment.md](apportionment.md).
- `src/cache.ts` — hashes the receipt image (SHA-256) into a stable receipt id, and stores,
  reads, and deletes cached receipts in `localStorage`.
- `src/store.ts` — the receipt document in one Zustand store: the computed receipt, the
  title, the people, and the item-to-owner assignments. It also runs the scan, so the call
  survives the navigation that starts it. Mutations persist to the cache.
  Components read from the store instead of drilling props.
- `src/version.ts` — the app version, read from `VITE_APP_VERSION`, which the .NET build
  sets. A bare `npm run dev` or `npm test` falls back to `0.0.0-dev`. See
  [versioning.md](versioning.md).
- `src/viewTransition.ts` — wraps a DOM update in `document.startViewTransition` so the
  dropzone and the receipt panel morph into each other. Falls back to a plain update when
  the API is missing or `prefers-reduced-motion` is set.

Routing uses React Router. The URL path names the screen: `/` is upload, `/receipt/<id>`
is a saved receipt. `src/routes/UploadFlow.tsx` hashes the file, starts the scan, and
navigates to the receipt; `src/routes/ReceiptView.tsx` shows the skeleton while the scan
runs, hydrates a saved receipt, and bails to upload when an id is not cached. `App`
renders a shared `Footer` on every screen; it reads `APP_VERSION` and shows
`kkb <version>`.

## Caching and bookmarking

Every uploaded image is hashed with SHA-256; the hex digest is the receipt's
id. The computed receipt, the editable title, the people added, and the item-to-owner
assignments are stored in `localStorage` under `kkb:<id>`.

The id is the URL path (`/receipt/<id>`), so a receipt can be bookmarked. Reopening a
bookmark loads the saved receipt from `localStorage` and skips the Gemini call. Uploading
the same image again also skips Gemini and restores the previously saved people and
assignments. The image itself is never stored — only the id and the row data. Deleting a
receipt removes the `kkb:<id>` entry and the app navigates back to upload; an id with no
saved copy falls back to upload the same way.

Cached receipts carry a schema version. Business rules can change how discounts are
computed; an old cached copy is then dropped and re-scanned on the next upload, because
re-reading stale figures would show wrong money.

If the id has no saved receipt (cache cleared or different browser), the app falls back to
the upload screen. A full `localStorage` is tolerated: the receipt still works, it just is
not cached for the next visit.

## Two screens

1. Upload — drag-and-drop area with a clear call to action. Accepts JPG, PNG, WebP, HEIC,
   HEIF.
2. Result — a line-item table (amount, VAT share, service charge share, line total) and a
   summary (item amount total, discount when present, service charge with its rate, bill
   total). Amount, discount, and service charge cells are editable; editing an amount or
   discount recomputes that line's VAT and re-proportions the service charge shares. The
   header shows the
   receipt title, "Untitled Receipt" by default; click the edit icon to rename (capped at 200
   characters). The browser tab title is the receipt title suffixed with ` - KKB`, and falls
   back to the app's default once no receipt is loaded. A button returns to upload. An options button (`...`) beside it opens a
   context menu with Recalculate SC, Recalculate SC w/o Discount, and Delete receipt; choosing delete asks for confirmation, then
   deletes the saved receipt from `localStorage` and reveals the upload screen.

There is no separate processing screen. Selecting or dropping a photo moves straight to the
result screen. The dropzone box morphs into the receipt panel through the View Transitions
API; while the scan runs the panel shows the real layout with shimmering placeholders in
place of the title and the item rows. The people card carries a small animated receipt and
magnifying glass that traces its three rows, beside the OCR step messages that cycled on the
old processing screen. The scan result then crossfades into the real figures. The service
charge rate shimmers inline in its column header; every other label renders as normal. The
skeleton holds for at least 500ms, so a cached or fast scan still reads as motion instead of
a flash. Going back, or deleting, plays the same morph in reverse: the panel shrinks back
into the dropzone. The browser back and forward buttons run the same morph;
`src/viewTransition.ts` listens for `popstate`, starts the transition, and resolves it once
React commits the new location. `main.tsx` sets `useTransitions={false}` on `BrowserRouter`
so a navigation updates the DOM synchronously inside the transition instead of on a deferred
schedule. `prefers-reduced-motion` skips the morphs, the tracer, and the shimmer.

The scan runs in the store, not in a component, so it survives the navigation that starts
it. The receipt id — the SHA-256 of the image — is known before the Gemini call, so the
browser navigates to `/receipt/<id>` immediately and renders the skeleton there. A failed
scan transitions back to upload and shows the server's message.

Tooltips are one small overlay that follows the cursor. Above 800px, hovering the owner
column names its people; the title shows the full title when it is cut off or the edit hint
over the edit icon, and the options button labels itself. Since the
tooltip needs content, it works everywhere.

Below 800px every popup except the delete confirmation becomes a bottom sheet: the
options context menu, the owner picker, and the tooltip breakdowns. The sheet slides up
from the screen bottom, closes on backdrop tap, handle drag, or Escape, and locks body
scroll while open. Tooltips open on tap there instead of hover: tapping a row or bill
total reveals its amount, discount, and service charge, and tapping a cut-off title shows
the full title. At 600px and below the owner column merges into the item cell: the item
name in bold, the owners beneath it as text — `Damian`, `Damian and Raisa`, or
`Damian, Raisa, and 2 others`, with each name cut to 10 characters. Tapping the cell opens
the picker sheet; an unowned item shows `+ Assign owner`. The picker carries Select all and
Select none, which assign or clear every name the search currently shows.

The layout is scaled to 90% of a full-size design, value by value, at every viewport (the
browser `zoom` property is unreliable on mobile, so the sizes are set explicitly). Below
800px the table shows only owner, item, and total; at 600px and below the owner column
folds into the item cell, leaving item and total. There the tooltip also covers a total
figure: tapping a row total reveals that row's amount, discount, and service charge, and
the bill total's shows the summary figures.

## The Gemini call

The browser talks only to `/api/receipts/scan`. The API keeps the Gemini key and model; the
browser never sees them. A failed call shows the server's `detail` message on the upload
screen. `api.ts` throws a plain `Error`; `UploadFlow` catches it and renders the message.
See [backend.md](backend.md) for the route, the upload contract, and how to configure the
key and model.

## Running

Start the API first, then the SPA from `src/Kkb.Web`:

    dotnet run --project src/Kkb.Api   # http://localhost:5174
    npm run dev                        # hot reload, http://localhost:5173
    npm run build                      # type-check (tsc -b) and emit the SPA to dist/
    npm run preview                    # serve the built SPA

Vite's dev server proxies `/api` to the API, so the SPA is same-origin in dev. A running
API also serves the built SPA at http://localhost:5174 when `dist/` exists. The built SPA
is served as three static files; every URL path must be rewritten to `index.html`. Vite's
dev and preview servers and the API's SPA serving all do this, so a `/receipt/<id>`
bookmark never 404s.
