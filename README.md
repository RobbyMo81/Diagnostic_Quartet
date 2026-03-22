# Diagnostic Duet

TypeScript coordination layer for the Diagnostic Family platform. Provides the
DB adapter, migration runner, and operator UI panels over the shared
`diagnostic_family.db` SQLite substrate.

## Workspace DB Path Invariant

**CRITICAL:** Duet must always connect to the workspace database at `../.Diagnostic_Quartet/diagnostic_family.db`.
See [WORKSPACE_DB_PATH_INVARIANT.md](../WORKSPACE_DB_PATH_INVARIANT.md) for the complete rationale and architectural
requirements. `Database_Files/` contains schema seeds only and is never used for runtime operation.

## Ownership Boundary

**Diagnostic_Duet owns only its own directory.** This is a hard constraint:

- All implementation files live under `Diagnostic_Duet/` — no code is placed in
  `Diagnostic_Quartet/`, `Diagnostic_Trio/`, or `Database_Files/`.
- Runtime code in Duet does **not** write to those directories at any point.
- Duet resolves the active database from the workspace at `../.Diagnostic_Quartet/diagnostic_family.db`
  (canonical runtime location per workspace invariant) and treats `findings`,
  `quartet_artifacts`, and `token_ledger` as **read-only**. Only `runs` rows may
  be written by Duet, and only for runs Duet initiates.
- Modifications to `Database_Files/` (seed/schema files) or any file
  under `Diagnostic_Quartet/` or `Diagnostic_Trio/` are out of scope for Duet
  development.

## Components

- `src/db/DiagnosticDB.ts`: Primary DB adapter with `open()` and query method
  surface.
- `src/db/migrations.ts`: Schema migration runner with idempotent application
  behavior.
- `src/db/queries.ts`: Prepared statement definitions and SQL constants.
- `src/db/types.ts`: Shared type contracts for runs, evidence, artifacts, drift,
  and token metrics.
- `src/ui/app.ts`: Root UI composition and active-run coordination.
- `src/telemetry/logger.ts`: Structured telemetry logger for API lifecycle and
  runtime errors.
- `src/ui/telemetry.ts`: Browser-side telemetry helpers for UI load and error
  events.
- `src/ui/panels/*`: Panel modules for run picker, quartet, trio, drift, tokens,
  and journal.
- `src/index.ts`: CLI entry for `duet open <db-path>`.
- `tests/*`: Unit tests for DB adapter and migration runner.

## Getting Started

1. Install dependencies:
   - `npm install`
2. Start the UI:
  - `npm run dev` (loads `vite.config.ts`, including `/api` middleware)
3. Launch CLI open command:
   - `npm run open -- open ./diagnostic.db`
4. Run tests:
   - `npm test`

## DB Path Configuration

Duet uses one runtime DB location only:

1. `<workspace>/.Diagnostic_Quartet/diagnostic_family.db`

Duet resolves this canonical location by walking current-directory ancestry for
`.Diagnostic_Quartet/diagnostic_family.db`. Any provided override (`--db`,
`DUET_DB_PATH`, or `DIAGNOSTIC_DB_PATH`) must match that canonical location or
Duet will reject startup.

**Critical Requirement:** The `Database_Files/` directory contains schema seeds
only and is not used for runtime operation. Connection to any non-canonical
location is non-compliant.

## Telemetry and Issue Handling

- API lifecycle events are emitted as structured JSON logs with request IDs,
  route metadata, status code, and duration.
- DB startup and API exceptions are logged as structured error events.
- UI run/panel/drift loading emits structured info/warn/error events for
  operator diagnostics.
- API failures are surfaced to callers with JSON error payloads and an
  `X-Request-Id` response header to correlate failures with logs.

### Agent-usable JSON event logging

Duet now emits newline-delimited JSON (JSONL) events suitable for automated
agent ingestion:

- API/server events: `duet-api` scope from `vite.config.ts`
- UI/browser events: `duet-ui` scope from `src/ui/telemetry.ts`

Default sink path:

- `<workspace>/.Diagnostic_Quartet/duet-events.jsonl`

Override sink path:

- `DUET_EVENT_LOG_PATH=/abs/path/to/events.jsonl`

Retention behavior (stateful watch):

- Telemetry is written as rotated JSONL files in the sink directory with
  `duet-events-*.jsonl` naming.
- A stateful watcher enforces total stored telemetry between **100 MB and
  150 MB**.
- When total size exceeds 150 MB, Duet deletes the **oldest files first** until
  retained size falls to approximately 100 MB.
- Watch state persists in `duet-events.state.json` to preserve rotation order
  across restarts.

Each JSON object includes:

- `scope`: `duet-api` or `duet-ui`
- `level`: `info`, `warn`, `error`
- `event`: stable event key (for example `api.request`, `api.response.error`,
  `panels.load.failed`)
- `message`: human-readable summary
- `requestId`: optional request correlation id
- `details`: optional event metadata object
- `error`: optional normalized error object
- `timestamp`: ISO-8601 UTC timestamp

Example event:

```json
{"scope":"duet-api","level":"info","event":"api.response","message":"API request completed","requestId":"f1f3...","details":{"method":"GET","pathname":"/api/runs","statusCode":200,"durationMs":8},"timestamp":"2026-03-22T23:10:22.418Z"}
```

## Shared Run-State Contract

Connected family operation requires a strict run-state contract:

- Quartet initializes the active DB and applies schema migrations.
- Trio creates or ensures `runs` rows for Trio-initiated `run_id` values before
  writing `findings` or `token_ledger`.
- Duet creates `runs` rows only for Duet-initiated runs.
- Duet does not insert into `findings` for Trio/Quartet output paths.

Rationale: `findings.run_id` is foreign-key linked to `runs.run_id`, so all
finding writes require a pre-existing run record.

## Verification Checks (Operator)

Use these checks against the active DB after a Trio or Duet run:

```sql
PRAGMA foreign_key_list(findings);
SELECT run_id FROM runs ORDER BY created_at DESC LIMIT 5;
SELECT run_id, tool, probe_family FROM findings ORDER BY id DESC LIMIT 5;
```

Expected outcome:

- every `findings.run_id` appears in `runs.run_id`
- no foreign key errors are emitted during Trio or Duet writes
