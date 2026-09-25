# Docs

How the system works and why. Conventions for writing code live in [AGENTS.md](../AGENTS.md).

The app is a single React frontend. A receipt photo is sent straight to Gemini from the
browser, the returned line items are exploded into one row per unit, and every figure a
diner cares about is derived in `src/calc.ts` from the constants in `src/constants.ts`.

[frontend.md](frontend.md) — the SPA, its screens, scanning, caching and bookmarking, and
running it.

[billing.md](billing.md) — Philippine restaurant billing. VAT-inclusive prices, service
charge, what a receipt does and does not let you derive.

[apportionment.md](apportionment.md) — how VAT and service charge land on each line without
losing centavos.

[tasks/](tasks/) — open tasks.
