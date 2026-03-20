import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";

import { DiagnosticDB } from "../src/db/DiagnosticDB";
import { DatabaseMigrationStore, MigrationRunner } from "../src/db/migrations";

class FakeStore {
  private version = 0;
  public readonly executed: string[] = [];

  public getVersion(): number {
    return this.version;
  }

  public setVersion(version: number): void {
    this.version = version;
  }

  public execute(sql: string): void {
    this.executed.push(sql);
  }
}

describe("MigrationRunner", () => {
  it("applies all pending migrations from version 0", () => {
    const store = new FakeStore();
    const runner = new MigrationRunner();

    const applied = runner.applyPending(store);

    expect(applied).toEqual([1, 2]);
    expect(store.getVersion()).toBe(2);
    expect(store.executed.length).toBeGreaterThan(0);
  });

  it("applies both v1 and v2 migrations from scratch", () => {
    const store = new FakeStore();
    const runner = new MigrationRunner();

    const applied = runner.applyPending(store);

    expect(applied).toEqual([1, 2]);
    expect(store.getVersion()).toBe(2);
  });

  it("applies only v2 when v1 is already applied", () => {
    const store = new FakeStore();
    store.setVersion(1);
    const runner = new MigrationRunner();

    const applied = runner.applyPending(store);

    expect(applied).toEqual([2]);
    expect(store.getVersion()).toBe(2);
  });

  it("is idempotent on re-run after both migrations applied", () => {
    const store = new FakeStore();
    const runner = new MigrationRunner();

    runner.applyPending(store);
    const executedCountAfterFirst = store.executed.length;

    const appliedSecond = runner.applyPending(store);

    expect(appliedSecond).toEqual([]);
    expect(store.executed.length).toBe(executedCountAfterFirst);
    expect(store.getVersion()).toBe(2);
  });
});

describe("DatabaseMigrationStore", () => {
  it("bootstraps schema_migrations table on construction", () => {
    const rawDb = new Database(":memory:");
    new DatabaseMigrationStore(rawDb);
    const tables = (
      rawDb.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<Record<string, unknown>>
    ).map((r) => r["name"]);
    expect(tables).toContain("schema_migrations");
    rawDb.close();
  });

  it("getVersion() returns 0 on empty schema_migrations", () => {
    const rawDb = new Database(":memory:");
    const store = new DatabaseMigrationStore(rawDb);
    expect(store.getVersion()).toBe(0);
    rawDb.close();
  });

  it("setVersion() records version and getVersion() reflects it", () => {
    const rawDb = new Database(":memory:");
    const store = new DatabaseMigrationStore(rawDb);
    store.setVersion(1);
    expect(store.getVersion()).toBe(1);
    rawDb.close();
  });

  it("applies all migrations and reaches version 2", () => {
    const rawDb = new Database(":memory:");
    const store = new DatabaseMigrationStore(rawDb);
    const applied = new MigrationRunner().applyPending(store);
    expect(applied).toEqual([1, 2]);
    expect(store.getVersion()).toBe(2);
    rawDb.close();
  });

  it("is idempotent when applied twice on the same DB", () => {
    const rawDb = new Database(":memory:");
    const store = new DatabaseMigrationStore(rawDb);
    new MigrationRunner().applyPending(store);
    const appliedSecond = new MigrationRunner().applyPending(store);
    expect(appliedSecond).toEqual([]);
    expect(store.getVersion()).toBe(2);
    rawDb.close();
  });

  it("v2 adds deleted_at column to runs table", () => {
    const rawDb = new Database(":memory:");
    const store = new DatabaseMigrationStore(rawDb);
    new MigrationRunner().applyPending(store);
    const cols = (
      rawDb.prepare("PRAGMA table_info(runs)").all() as Array<Record<string, unknown>>
    ).map((r) => r["name"]);
    expect(cols).toContain("deleted_at");
    rawDb.close();
  });

  it("upgrade from v1 to v2 adds deleted_at without data loss", () => {
    const rawDb = new Database(":memory:");
    // Apply only v1 manually
    const store = new DatabaseMigrationStore(rawDb);
    const v1Store = { getVersion: () => 0, setVersion: (v: number) => store.setVersion(v), execute: (sql: string) => store.execute(sql) };
    // Apply v1 only via fake store pre-seeded at 0 then stop before v2
    rawDb.exec("CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, host TEXT NOT NULL, started_at TEXT NOT NULL, ended_at TEXT, status TEXT NOT NULL)");
    store.setVersion(1);
    // Insert a row before v2
    rawDb.exec("INSERT INTO runs(id, host, started_at, status) VALUES ('r1','host1','2026-01-01','running')");
    // Now apply v2
    const applied = new MigrationRunner().applyPending(store);
    expect(applied).toEqual([2]);
    // Row still present
    const row = rawDb.prepare("SELECT * FROM runs WHERE id = 'r1'").get() as Record<string, unknown>;
    expect(row["id"]).toBe("r1");
    expect(row["deleted_at"]).toBeNull();
    rawDb.close();
  });
});

describe("DiagnosticDB migration on open", () => {
  it("applies migrations automatically on open()", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    db.open();
    const internal = (db as unknown as { db: Database.Database }).db;
    const tables = (
      internal.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<Record<string, unknown>>
    ).map((r) => r["name"]);
    expect(tables).toContain("schema_migrations");
    expect(tables).toContain("runs");
    db.close();
  });

  it("reaches version 2 after open() on a fresh DB", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    db.open();
    const internal = (db as unknown as { db: Database.Database }).db;
    const version = (
      internal.prepare("SELECT MAX(version) AS v FROM schema_migrations").get() as Record<string, unknown>
    )["v"] as number;
    expect(version).toBe(2);
    db.close();
  });
});
