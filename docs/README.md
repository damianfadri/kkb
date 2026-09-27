# Docs

How the system works and why. Conventions for writing code live in [AGENTS.md](../AGENTS.md).

The app is an ASP.NET Core API and a React frontend. A receipt photo is uploaded to the
API, which forwards it to Gemini; the returned line items are exploded into one row per
unit in the browser, and every figure a diner cares about is derived in `src/calc.ts` from
the constants in `src/constants.ts`.

[frontend.md](frontend.md) — the SPA, its screens, scanning, caching and bookmarking, and
running it.

[backend.md](backend.md) — the API, the CQRS layout, the endpoint, the upload contract,
and configuration.

[versioning.md](versioning.md) — one git-derived version for the API and the SPA, and where
it shows.

[billing.md](billing.md) — Philippine restaurant billing. VAT-inclusive prices, service
charge, what a receipt does and does not let you derive.

[apportionment.md](apportionment.md) — how VAT and service charge land on each line without
losing centavos.

[tasks/](tasks/) — open tasks.

[apportionment.md](apportionment.md) — how VAT and service charge land on each line without
losing centavos.

[tasks/](tasks/) — open tasks.
