# Conventions

All generated code follows this file.
If a task needs a break from it, ask first.
This file wins over local habit and idiom.

## Common

Applies to C# and TypeScript.

### Comments

No comments in code.
No line comments. No block comments. No JSDoc. No XML docs.
Name things so the code reads without them.
Explain why in `docs/` or the commit, never in the file.

### Branching

No ternary. No `? :` in C#. No `? :` in TypeScript.
Use `if` and `else` with early returns instead.
`??`, `?.`, `||`, and `&&` stay allowed. They are not ternary.

### Flow

Check preconditions first. Return early.
Do not nest `if` blocks to avoid a return.
One idea per block. Flat reads better than nested.

### Tuples

No tuples.
Use a named record instead.
Names carry meaning. Positions do not.

### Async

Prefer async await over observables.
Use tasks in C#. Use promises in TypeScript.

### Errors

No empty catch.
Log the error or let it propagate.

## C#

### Static

No static methods except in extension classes.
One extension class per extended type.
Name the file `<ExtendedClass>Extensions.cs`.
Name the class `<ExtendedClass>Extensions`.
Mark the class static.
Mark each method static.
Use `this` on the first parameter.
Put instance logic in instance methods on injectable services instead.

### Types

Seal every class and record by default.
Unseal only when inheritance is planned.
Keep one public type per file.
Name the file after the type.

### Construction

Use primary constructors for injected dependencies.
Take each dependency as a primary parameter.
Do not add a classic constructor body only to assign fields.

### Async

Name async methods with an `Async` suffix.
Take `CancellationToken` as the last parameter.
Pass it through to every awaited call that takes one.

## TypeScript

### Imports

Use `import type` for type-only imports.
Do not mix type and value imports in one statement.

### Functions

Prefer small named functions over nested clutter.
Keep arithmetic pure.
Split lines when they go beyond 80 characters.

### TSX

One component per folder.
Name the folder after the component.
Put the component at `components/<Name>/<Name>.tsx`.
Put styles at `components/<Name>/<Name>.css`.
Import the CSS from the component file.
Import components by full path. No barrels.

Define props as `interface <Name>Props` above the component.
Do not export the props interface.
Export the component as `export default function <Name>`.
Destructure props in the parameter list.
Put the main component first. Put helpers below.
Keep helpers unexported. Keep them small and named.

Export shared hooks as `export function useName`.
Keep a hook in the file that owns it.
Subscribe to the store per field with `useReceiptStore((s) => s.field)`.
Do not select the whole store.
Subscribe directly. Do not drill document state through props.
Callback props like `onClose` stay allowed.

Components render. They never compute business totals.
Put arithmetic in `calc.ts`. Put display strings in `format.ts`.

No ternary in TSX. The Common ban applies.
Use early returns for alternate UI.
Use `&&` for optional blocks.
Build className from an array with `filter(Boolean).join(' ')`.
Use `?.` and `??` for fallbacks.
Hoist conditional props above the return with `if`.

## Existing code

Old code may break these rules.
Do not refactor it for style alone.
When a task touches code that breaks them, ask
whether to bring it into compliance or keep local style.
