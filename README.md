# Diagnostic Duet

TypeScript coordination layer for the Diagnostic Family platform. Provides the DB adapter, migration runner, and operator UI panels over the shared `diagnostic_family.db` SQLite substrate.

## Ownership Boundary

**Diagnostic_Duet owns only its own directory.** This is a hard constraint:

- All implementation files live under `Diagnostic_Duet/` — no code is placed in `Diagnostic_Quartet/`, `Diagnostic_Trio/`, or `Database_Files/`.
- Runtime code in Duet does **not** write to those directories at any point.
- Duet opens the DB at a configurable path (default `../Database_Files/diagnostic_family.db`) but treats `findings`, `quartet_artifacts`, and `token_ledger` as **read-only**. Only `runs` rows may be written by Duet, and only for runs Duet initiates.
- Modifications to `Database_Files/diagnostic_family_schema.sql` or any file under `Diagnostic_Quartet/` or `Diagnostic_Trio/` are out of scope for Duet development.

## Components

- `src/db/DiagnosticDB.ts`: Primary DB adapter with `open()` and query method surface.
- `src/db/migrations.ts`: Schema migration runner with idempotent application behavior.
- `src/db/queries.ts`: Prepared statement definitions and SQL constants.
- `src/db/types.ts`: Shared type contracts for runs, evidence, artifacts, drift, and token metrics.
- `src/ui/app.ts`: Root UI composition and active-run coordination.
- `src/ui/panels/*`: Panel modules for run picker, quartet, trio, drift, tokens, and journal.
- `src/index.ts`: CLI entry for `duet open <db-path>`.
- `tests/*`: Unit tests for DB adapter and migration runner.

## Getting Started

1. Install dependencies:
   - `npm install`
2. Start the UI:
   - `npm run dev`
3. Launch CLI open command:
   - `npm run open -- open ./diagnostic.db`
4. Run tests:
   - `npm test`

## DB Path Configuration

The DB path is resolved in priority order:

1. `--db <path>` CLI flag
2. `DUET_DB_PATH` environment variable
3. Default: `../Database_Files/diagnostic_family.db` relative to the Duet root
