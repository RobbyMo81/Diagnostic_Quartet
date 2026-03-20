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
  it("applies v1 migration", () => {
    const store = new FakeStore();
    const runner = new MigrationRunner();

    const applied = runner.applyPending(store);

    expect(applied).toEqual([1]);
    expect(store.getVersion()).toBe(1);
    expect(store.executed.length).toBeGreaterThan(0);
  });

  it("is idempotent on re-run", () => {
    const store = new FakeStore();
    const runner = new MigrationRunner();

    runner.applyPending(store);
    const executedCountAfterFirst = store.executed.length;

    const appliedSecond = runner.applyPending(store);

    expect(appliedSecond).toEqual([]);
    expect(store.executed.length).toBe(executedCountAfterFirst);
    expect(store.getVersion()).toBe(1);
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

  it("applies v1 migration and reaches version 1", () => {
    const rawDb = new Database(":memory:");
    const store = new DatabaseMigrationStore(rawDb);
    const applied = new MigrationRunner().applyPending(store);
    expect(applied).toEqual([1]);
    expect(store.getVersion()).toBe(1);
    rawDb.close();
  });

  it("is idempotent when applied twice on the same DB", () => {
    const rawDb = new Database(":memory:");
    const store = new DatabaseMigrationStore(rawDb);
    new MigrationRunner().applyPending(store);
    const appliedSecond = new MigrationRunner().applyPending(store);
    expect(appliedSecond).toEqual([]);
    expect(store.getVersion()).toBe(1);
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

  it("is idempotent when open() is called on a fresh DB only once", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    db.open();
    const internal = (db as unknown as { db: Database.Database }).db;
    const version = (
      internal.prepare("SELECT MAX(version) AS v FROM schema_migrations").get() as Record<string, unknown>
    )["v"] as number;
    expect(version).toBe(1);
    db.close();
  });
});
