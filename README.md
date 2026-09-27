# KKB

## Overview

KKB splits a restaurant bill. Upload a receipt photo; the API forwards it to
Gemini, and the app explodes the returned line items into one row per unit,
derives VAT and each line's share of the service charge, and totals what each
person owes. All arithmetic runs in the browser.

## Prerequisites

* .NET SDK
* Node.js (npm ships with Node)
* A Gemini API key
  * The API needs it to scan. Get one from Google AI Studio.

## Running the Project

1. Clone this project locally.

2. Restore dependencies.

   ```powershell
   dotnet restore Kkb.slnx
   ```

   This restores the NuGet packages and, when `node_modules` is missing, runs
   `npm ci` for the SPA.

3. Set your Gemini API key. It lives on the API, never in the browser. Run this
   from `src/Kkb.Api`:

   ```powershell
   dotnet user-secrets set "Gemini:ApiKey" "<key>"
   ```

   In production, use the `Gemini__ApiKey` environment variable instead. See
   [docs/backend.md](docs/backend.md) for the model and rate-limit settings.

4. Run the API.

   ```powershell
   dotnet run --project src/Kkb.Api
   ```

   It listens on http://localhost:5174.

5. Run the SPA in a second terminal.

   ```powershell
   dotnet run --project src/Kkb.Web
   ```

   Or, from `src/Kkb.Web`, run `npm run dev`. Open http://localhost:5173. Vite
   proxies `/api` to the API, so no CORS is needed.

Other commands:

```powershell
dotnet build Kkb.slnx   # build the API and the SPA
npm test                # run the SPA suite, from src/Kkb.Web
```

## Usage

1. Upload a receipt photo. Drop it onto the drop area, or click "Choose a
   receipt photo". The app accepts JPG, PNG, WebP, HEIC, and HEIF.

   ![The upload screen](docs/images/upload.png)

2. Wait while Gemini reads the photo. The drop area morphs into the receipt
   panel, which shows the scan progress and placeholder rows until the scan
   lands.

   ![The processing screen](docs/images/processing.png)

3. Check the scan on the result screen. Each row lists the amount, its share of
   the service charge, and the row total. The chips at the top total each
   person's share.

   ![The result screen](docs/images/result.png)

4. Assign items to people from the owner cell on a row. A row can belong to more
   than one person, and its total splits between them.

   ![The owner picker](docs/images/owner-picker.png)

5. Edit a cell to correct the scan. The amount, discount, and service charge
   cells are editable, and an edit recomputes the row.

6. Open the "..." menu to recalculate the service charge or to delete the
   receipt and its saved copy.

7. The result URL contains the receipt id, so it is bookmarkable. Reopening it
   loads the saved copy and skips the scan.

## Editor

`.editorconfig` follows dotnet/runtime's, with two deltas noted at
its top. `dotnet format` enforces it.

VS Code format on save is per-dev (`.vscode/` is gitignored).
Add to your user `settings.json`:

    "[csharp]": {
        "editor.defaultFormatter": "ms-dotnettools.csharp",
        "editor.formatOnSave": true
    },
    "editor.codeActionsOnSave": {
        "source.organizeImports": "explicit"
    }
