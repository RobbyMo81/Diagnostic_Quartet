# AGENTS

## Ownership Boundary

**Diagnostic_Duet is the only directory you may modify.** This rule is absolute:

- Never create, edit, or delete files under `Diagnostic_Quartet/`, `Diagnostic_Trio/`, or `Database_Files/`.
- Never emit runtime code that writes to those directories at any path.
- Duet reads `findings`, `quartet_artifacts`, and `token_ledger` as read-only entities. Only `runs` rows may be written by Duet, and only for runs Duet initiates.
- The DB path must come from the runtime (default, env var, or CLI flag) — never hardcoded.

## Codex Instructions (Diagnostic Duet)

- Implement in small, testable increments.
- Keep DB access centralized in `src/db/DiagnosticDB.ts`.
- Add or change SQL only via `src/db/queries.ts`.
- Guard migration changes with idempotent tests in `tests/migrations.test.ts`.
- Prefer explicit TypeScript types over `any`.
- Keep UI panels independent and composable from `src/ui/app.ts`.
- Do not couple panel rendering to SQLite details directly.
- Add one test per new DB query method before wiring UI usage.

## Delivery Pattern

- Step 1: Add/adjust types.
- Step 2: Add SQL and DB adapter method.
- Step 3: Add tests for method + migration impact.
- Step 4: Wire panel behavior and verify rendering.
