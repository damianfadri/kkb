# Frontend

`Kkb.Web` is a single React single-page app, built and served by Vite. A receipt photo goes
to the backend API, which forwards it to Gemini and returns the scan. All arithmetic
happens here.

The vitest suite lives at `tests/Kkb.Web.Tests` in the repo root, next to the xunit project
`tests/Kkb.Api.Tests`; a wrapper `Kkb.Web.Tests.csproj` puts it in the solution. It runs from the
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
  title, the people, and the item-to-owner assignments. Mutations persist to the cache.
  Components read from the store instead of drilling props.
- `src/version.ts` — the app version, read from `VITE_APP_VERSION`, which the .NET build
  sets. A bare `npm run dev` or `npm test` falls back to `0.0.0-dev`. See
  [versioning.md](versioning.md).

Routing uses React Router. The URL path names the screen: `/` is upload, `/receipt/<id>`
is a saved receipt. `src/routes/UploadFlow.tsx` runs the upload-to-scan flow and navigates
to the receipt; `src/routes/ReceiptView.tsx` hydrates the receipt for an id and bails to
upload when that id is not cached. `App` renders a shared `Footer` on every screen; it
reads `APP_VERSION` and shows `Generated using KKB <version>`.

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

## Three screens

1. Upload — drag-and-drop area with a clear call to action. Accepts JPG, PNG, WebP, HEIC,
   HEIF.
2. Processing — animated status that cycles through fake-sounding OCR steps. It is a
   spinner for however long the Gemini call takes.
3. Result — a line-item table (amount, VAT share, service charge share, line total) and a
   summary (item amount total, discount when present, service charge with its rate, bill
   total). Amount, discount, and service charge cells are editable; editing an amount or
   discount recomputes that line's VAT and re-proportions the service charge shares. The
   header shows the
   receipt title, "Untitled Receipt" by default; click the edit icon to rename (capped at 200
   characters). A button returns to upload. An options button (`...`) beside it opens a
   context menu with Recalculate SC, Recalculate SC w/o Discount, and Delete receipt; choosing delete asks for confirmation, then deletes the
   saved receipt from `localStorage`, plays a crumple animation, and reveals the upload
   screen.

Tooltips are one small overlay that follows the cursor. Hovering the owner column names its
people, the title shows the full title when it is cut off or the edit hint over the edit
icon, and the options button labels itself. Since the
tooltip needs content, it works everywhere.

Below 800px every popup except the delete confirmation becomes a bottom sheet: the
options context menu, the owner picker, and the tooltip breakdowns. The sheet slides up
from the screen bottom, closes on backdrop tap, handle drag, or Escape, and locks body
scroll while open. Tooltips open on tap there instead of hover: tapping a row or bill
total reveals its amount, discount, and service charge, and tapping a cut-off title shows
the full title. The owner column keeps hover-only names on desktop; on mobile the picker
sheet already lists the people.

The layout is scaled to 90% of a full-size design, value by value, at every viewport (the
browser `zoom` property is unreliable on mobile, so the sizes are set explicitly). Below
1280px the table additionally shows only owner, item, and total. There the tooltip also
covers a total figure: hovering a row total reveals that row's amount, discount, and
service charge, and the bill total's shows the summary figures.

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
