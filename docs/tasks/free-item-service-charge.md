# Open task: service charge on free items

**Status:** partially closed. The no-discount recalc path now charges a free line its
original net; the scan-time and with-discount paths still ignore it.

## The problem

A complimentary (free) line still draws service charge in the real world, but the model
does not represent it.

Scanned receipt (sample `791624139_2464194884062148_...jpg`):

- Carrot Cake Slice is on the paper at **0.00** — the store comped it, original retail 230.00.
- The shop still charged service charge on it: the printed service charge is computed on
  `230 / 1.12`, not on `0`.

Current behavior (`gemini.ts` prompt + `calc.ts`, [apportionment.md](../apportionment.md)):

    lineNet    = lineAmount / 1.12
    lineVat    = lineAmount - lineNet
    lineShare  = rate * lineNet          where rate = serviceCharge / netTotal

A free line has `lineAmount == 0`, so its `lineNet` is `0` and its share is `0`. It draws no
service charge. `apportionment.md` documents only the all-free-table case (net total zero,
whole charge becomes a Drift line). A single free line among paid lines is a different case
the model does not handle.

So the receipt's own arithmetic cannot be reproduced: the paper charged service charge on
the free line's original price, and the split disagrees with the paper.

## What this affects

- A scanned line carries one amount. A free item needs both its recorded `0` and its
  original retail value (230.00) for the share to come out right.
- `gemini.ts` trusts whatever the model returns as the amount. It has no field for an
  original price either.
- `calc.ts` derives each row's share from `amount`. It has no channel for an original price
  separate from the discounted one.

## Possible shapes

Not decided — this is for the designer to weigh.

1. Ask Gemini for an optional `originalAmount` per line, so a free line keeps both values.
   The share uses the original net while the subtotal uses the recorded amount.
2. Add a line-level complimentary flag and an original amount, defaulting original to
   recorded, and thread it through `calc.ts`.

The reconciliation invariant to keep: `sum(share)` still equals the service charge, and the
paper's rate is preserved for the free line (`230 / 1.12`).

## Acceptance

- A free line's service charge share reflects its original price, not `0`.
- Paid lines are unaffected.
- All existing apportionment behavior (drift, rounding) still holds.
- Docs updated here: `apportionment.md`, `billing.md` as the design lands.
- Tests cover: a free line among paid lines, a free line whose original price sits above the
  paid lines, the all-free table case still drifting, and reconciliation invariants.

## Partial fix landed

Recalculate service charge **without discount** now bases each line on its VAT-exclusive
gross, `amount / 1.12`, instead of `amount - vatAmount`. A comp'd line's stored
`vatAmount` is zero (it models the 100% discount), so the old formula charged service on
the full printed gross. The new one charges the original net: the 230.00 carrot with a
274.11 charge over nine lines now lands on a 2741.07 base and an exact 10% rate, with a
20.54 share on the carrot. See [apportionment.md](../apportionment.md).

Still open: the scan-time derivation (`compute`) and the with-discount recalc give a free
line a zero share, and neither has a channel for an `originalAmount` separate from the
recorded amount.

## Test note

The live Gemini model is non-deterministic, so an end-to-end scan test on amounts is flaky.
The free-item case above is the ground truth and should be the stable target once the model
supports it.
