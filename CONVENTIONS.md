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

No frontend-only rules yet.
Common rules apply.

## Existing code

Old code may break these rules.
Do not refactor it for style alone.
When a task touches code that breaks them, ask
whether to bring it into compliance or keep local style.
