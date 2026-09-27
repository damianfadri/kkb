# KKB

## Overview

In the Philippines, restaurants add a service charge that is added to the bill as one big total. This makes splitting the bill tricky when you have to figure out everyone's cut of that extra cost.

KKB, or "kanya-kanyang bayad" (lit. dutch treat) solves this by letting you upload a receipt to instantly compute exactly what each person owes. 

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


## Usage

1. Upload a receipt photo. Drop it onto the drop area, or click "Choose a
   receipt photo". The app accepts JPG, PNG, WebP, HEIC, and HEIF.

   ![The upload screen](docs/images/upload.png)

2. Wait while Gemini reads the photo.

   ![The processing screen](docs/images/processing.png)

3. Check the scan on the result screen. Each row lists the amount, its share of
   the service charge, and the row total. The chips at the top total each
   person's share.

   ![The result screen](docs/images/result.png)

4. Assign items to people from the owner cell on a row. A row can belong to more
   than one person, and its total splits between them.

   ![The owner picker](docs/images/owner-picker.png)