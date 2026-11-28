# Architecture

Standing conventions for this project. They apply to all features.

## Language and tooling

- TypeScript on Node 22.18 or later (installed in the workspace), ES modules. No `package.json` or build step is needed.
- Node runs `.ts` files directly by stripping types, so use only erasable TypeScript syntax: no `enum`, `namespace` or constructor parameter properties. Import local modules with their `.ts` extension.
- Tests use the built-in `node:test` runner and `node:assert/strict`. Run them with `node --test "test/**/*.test.ts"`.
- No runtime or development dependencies, and no network access.

## Layout

- Production code in `src/`, tests in `test/`, specifications and plans in `specs/`.
- File names are kebab-case.

## Boundaries

- The project is a library called in process. No HTTP, UI or database.
- Modules reach storage only through interfaces they own; tests supply in-memory implementations.
- Failures are reported by throwing the typed errors in `src/errors.ts`, so callers can tell them apart without parsing messages.
