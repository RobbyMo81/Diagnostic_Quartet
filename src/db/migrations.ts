import Database from "better-sqlite3";

export interface MigrationStateStore {
  getVersion(): number;
  setVersion(version: number): void;
  execute(sql: string): void;
}

export class DatabaseMigrationStore implements MigrationStateStore {
  public constructor(private readonly db: Database.Database) {
    this.db.exec(
      "CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER NOT NULL, applied_at TEXT NOT NULL)"
    );
  }

  public getVersion(): number {
    const row = this.db
      .prepare("SELECT MAX(version) AS version FROM schema_migrations")
      .get() as Record<string, unknown> | undefined;
    return (row?.["version"] as number | null) ?? 0;
  }

  public setVersion(version: number): void {
    this.db
      .prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)")
      .run(version, new Date().toISOString());
  }

  public execute(sql: string): void {
    this.db.exec(sql);
  }
}

export interface Migration {
  version: number;
  name: string;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: "initial_schema",
    statements: [
      "CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, host TEXT NOT NULL, started_at TEXT NOT NULL, ended_at TEXT, status TEXT NOT NULL)",
      "CREATE TABLE IF NOT EXISTS evidence_records(id TEXT PRIMARY KEY, run_id TEXT NOT NULL, osi_layer TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL, details TEXT)",
      "CREATE TABLE IF NOT EXISTS artifacts(id TEXT PRIMARY KEY, run_id TEXT NOT NULL, artifact_type TEXT NOT NULL, hash TEXT NOT NULL, size_bytes INTEGER NOT NULL, diff_status TEXT NOT NULL)",
      "CREATE TABLE IF NOT EXISTS drift_history(baseline_run_id TEXT NOT NULL, compared_run_id TEXT NOT NULL, dimension TEXT NOT NULL, summary TEXT NOT NULL, changed INTEGER NOT NULL)",
      "CREATE TABLE IF NOT EXISTS token_metrics(run_id TEXT NOT NULL, model TEXT NOT NULL, prompt_tokens INTEGER NOT NULL, completion_tokens INTEGER NOT NULL, total_tokens INTEGER NOT NULL, cost_usd REAL)",
      "CREATE TABLE IF NOT EXISTS journal_entries(run_id TEXT NOT NULL, timestamp TEXT NOT NULL, message TEXT NOT NULL, level TEXT NOT NULL)"
    ]
  },
  {
    version: 2,
    name: "soft_delete_runs",
    statements: [
      "ALTER TABLE runs ADD COLUMN deleted_at TEXT"
    ]
  }
];

export class MigrationRunner {
  public applyPending(store: MigrationStateStore): number[] {
    const currentVersion = store.getVersion();
    const pending = MIGRATIONS.filter((m) => m.version > currentVersion).sort(
      (a, b) => a.version - b.version
    );

    const applied: number[] = [];
    for (const migration of pending) {
      for (const statement of migration.statements) {
        store.execute(statement);
      }
      store.setVersion(migration.version);
      applied.push(migration.version);
    }

    return applied;
  }
}
