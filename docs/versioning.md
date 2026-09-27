# Versioning

One version covers the API and the SPA. It is `major.minor.release`, for example `1.0.17`. It
comes from [Nerdbank.GitVersioning](https://github.com/dotnet/Nerdbank.GitVersioning) (NBGV),
not from a number anyone edits by hand.

`version.json` at the repo root holds `major.minor`, today `1.0`. NBGV fills `release` with
the version height: the count of commits since `version.json` last changed. On `main` with
squash merges, every push raises it by one. Editing `version.json` resets it.

## Bumping

Every push to `main` raises `release` on its own, so a bug fix or small feature needs no
manual bump. Bump `version.json` by hand only for a notable change:

- `minor` — something important was added and users should upgrade now.
- `major` — the app is effectively new, so older saved receipts may not load. Reset `minor`
  to 0.

Never edit `release`. Editing `version.json` resets it, and it rises again from the next push.

## Where it shows

`Directory.Build.props` adds the NBGV package to every project, so the version is computed
once from git. The .NET build stamps it into `Kkb.Api` and passes it to the Vite build as
`VITE_APP_VERSION`.

- API: `GET /api/health` returns `{ "status": "healthy", "version": "1.0.x" }`. `AppVersion`
  reads the assembly's informational version and drops any prerelease or commit metadata.
- SPA: `src/version.ts` reads `import.meta.env.VITE_APP_VERSION`, falling back to
  `0.0.0-dev` when the backend does not set it, as in a bare `npm run dev` or `npm test`.
  `Footer` shows `Generated using KKB <version>` on every screen.

CI must clone full history (`fetch-depth: 0`) so NBGV can count commits. Both workflows set
it.
