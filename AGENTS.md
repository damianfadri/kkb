# KKB

A single React single-page app. Upload a receipt photo, get back exploded line items and
the service charge. All arithmetic — VAT, rate, per-line shares, reconciliation — lives in
the browser.

This file is conventions only — how to write code here. How the system works and why lives
in [docs/](docs/README.md). Read it before changing what the app computes.

## Docs

[docs/frontend.md](docs/frontend.md) — the SPA, its screens, scanning, running.
[docs/billing.md](docs/billing.md) — VAT-inclusive prices, service charge, rate derivation.
[docs/apportionment.md](docs/apportionment.md) — getting VAT and service charge onto each line.
[docs/tasks/](docs/tasks/) — open tasks, including a free line's service charge share.

Keep them current. A change to business rules or calculation lands in `docs/`, not here
and not in a code comment.

## Commands

Run from `src/Kkb.Web`:

    npm run dev       # hot reload, http://localhost:5173
    npm run build     # type-check (tsc -b) and emit the SPA to dist/
    npm run preview   # serve the built SPA

The Gemini key is a build-time env var: `VITE_GEMINI_API_KEY`. See docs/frontend.md.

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

- `src/gemini.ts` — the only network code. Sends the image to Gemini, parses
  `{ items: [{ name, quantity, amount, discount }], discount, serviceCharge }`; every
  `discount` is a percentage. Nothing else touches the wire.
- `src/constants.ts` — the configurable business numbers: `VAT_RATE`, rounding scales,
  drift tolerance, the `Drift` line name, Gemini key and model. Change a rate here; nothing
  else should have to move.
- `src/calc.ts` — the arithmetic. `explode` turns a quantity into one row per unit;
  `processReceipt` derives VAT, rate, per-line shares, totals, and closes drift.
  `applyItemEdit` recomputes a receipt after a line cell is edited.
- `src/store.ts` — the receipt document in one Zustand store: receipt, title, users,
  ownerOf. Mutations persist to `localStorage` through `cache.ts`. Components subscribe
  directly; no prop drilling for document state.
- `src/components/` — presentational React. Renders, never computes business totals.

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

One file, `src/types.ts`: `ScannedReceipt` (raw from Gemini), `ComputedReceipt` (what the
UI renders). Components take `ComputedReceipt`, never the raw scan.

## Error Handling

Let errors propagate. A rejected scan surfaces as a message on the upload screen.
`gemini.ts` throws plain `Error`s with a reason a diner can read.

## Code Style

- No comments. This includes JSDoc and inline notes. Name things so the code reads without
  them. Explain why in `docs/` or the commit.
- Prefer small named functions over nested clutter. Pure functions for arithmetic.
- Split lines when they go beyond 80 characters.

## Git

Squash merge only.
Conventional commits: feat:, fix:, chore:, docs:.
Branch format: type/short-description, e.g. feat/receipt-ocr.
