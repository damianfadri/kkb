# kkb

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
