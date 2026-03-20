import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DiagnosticDB } from "../src/db/DiagnosticDB";

function makeDb(): DiagnosticDB {
  const db = new DiagnosticDB({ path: ":memory:" });
  db.open(); // open() applies migrations automatically
  return db;
}

describe("DiagnosticDB lifecycle", () => {
  it("isOpen() returns true after open()", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    expect(db.isOpen()).toBe(false);
    db.open();
    expect(db.isOpen()).toBe(true);
    db.close();
  });

  it("isOpen() returns false after close()", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    db.open();
    db.close();
    expect(db.isOpen()).toBe(false);
  });

  it("throws if queried before open", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    expect(() => db.getRuns()).toThrowError(/not open/i);
  });

  it("throws after close()", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    db.open();
    db.close();
    expect(() => db.getRuns()).toThrowError(/not open/i);
  });

  it("close() is safe to call when already closed", () => {
    const db = new DiagnosticDB({ path: ":memory:" });
    db.open();
    db.close();
    expect(() => db.close()).not.toThrow();
  });
});

describe("DiagnosticDB queries (empty DB)", () => {
  let db: DiagnosticDB;

  beforeEach(() => {
    db = makeDb();
  });

  afterEach(() => {
    db.close();
  });

  it("getRuns() returns empty array", () => {
    expect(db.getRuns()).toEqual([]);
  });

  it("getEvidenceByRun() returns empty array", () => {
    expect(db.getEvidenceByRun("run-1")).toEqual([]);
  });

  it("getArtifactsByRun() returns empty array", () => {
    expect(db.getArtifactsByRun("run-1")).toEqual([]);
  });

  it("getDriftHistory() returns empty array", () => {
    expect(db.getDriftHistory("run-1")).toEqual([]);
  });

  it("getTokenMetricsByRun() returns empty array", () => {
    expect(db.getTokenMetricsByRun("run-1")).toEqual([]);
  });

  it("getJournalEntries() returns empty array", () => {
    expect(db.getJournalEntries("run-1")).toEqual([]);
  });
});

describe("DiagnosticDB queries (with data)", () => {
  let db: DiagnosticDB;
  let internal: import("better-sqlite3").Database;

  beforeEach(() => {
    db = makeDb();
    internal = (db as unknown as { db: import("better-sqlite3").Database }).db;
  });

  afterEach(() => {
    db.close();
  });

  it("getRuns() maps columns to Run interface", () => {
    internal
      .prepare(
        "INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)"
      )
      .run("r1", "host-a", "2026-01-01T00:00:00Z", null, "success");

    const runs = db.getRuns();
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({
      id: "r1",
      host: "host-a",
      startedAt: "2026-01-01T00:00:00Z",
      status: "success"
    });
  });

  it("getEvidenceByRun() filters by runId", () => {
    internal
      .prepare(
        "INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)"
      )
      .run("e1", "run-A", "L3", "IP check", "ok");
    internal
      .prepare(
        "INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)"
      )
      .run("e2", "run-B", "L4", "TCP check", "warn");

    const results = db.getEvidenceByRun("run-A");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "e1", runId: "run-A", osiLayer: "L3" });
  });

  it("getArtifactsByRun() maps columns to ArtifactRecord", () => {
    internal
      .prepare(
        "INSERT INTO artifacts(id, run_id, artifact_type, hash, size_bytes, diff_status) VALUES (?,?,?,?,?,?)"
      )
      .run("a1", "run-A", "pcap", "abc123", 512, "same");

    const results = db.getArtifactsByRun("run-A");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "a1", sizeBytes: 512, diffStatus: "same" });
  });

  it("getDriftHistory() maps columns to DriftRecord by host", () => {
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("r1", "host-drift", "2026-01-01T00:00:00Z", null, "success");
    internal
      .prepare(
        "INSERT INTO drift_history(baseline_run_id, compared_run_id, dimension, summary, changed) VALUES (?,?,?,?,?)"
      )
      .run("r0", "r1", "routing", "route changed", 1);

    const results = db.getDriftHistory("host-drift");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      baselineRunId: "r0",
      comparedRunId: "r1",
      changed: true
    });
  });

  it("getTokenMetricsByRun() maps columns to TokenMetric", () => {
    internal
      .prepare(
        "INSERT INTO token_metrics(run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd) VALUES (?,?,?,?,?,?)"
      )
      .run("run-A", "gpt-4", 100, 50, 150, 0.003);

    const results = db.getTokenMetricsByRun("run-A");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      runId: "run-A",
      model: "gpt-4",
      promptTokens: 100,
      totalTokens: 150
    });
  });

  it("getJournalEntries() maps columns to JournalEntry", () => {
    internal
      .prepare(
        "INSERT INTO journal_entries(run_id, timestamp, message, level) VALUES (?,?,?,?)"
      )
      .run("run-A", "2026-01-01T01:00:00Z", "scan started", "info");

    const results = db.getJournalEntries("run-A");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ runId: "run-A", message: "scan started", level: "info" });
  });

  it("getJournalEntries() returns entries in chronological order (timestamp ASC)", () => {
    const insert = internal.prepare(
      "INSERT INTO journal_entries(run_id, timestamp, message, level) VALUES (?,?,?,?)"
    );
    insert.run("run-A", "2026-01-01T01:02:00Z", "third", "warn");
    insert.run("run-A", "2026-01-01T01:00:00Z", "first", "info");
    insert.run("run-A", "2026-01-01T01:01:00Z", "second", "error");

    const results = db.getJournalEntries("run-A");
    expect(results).toHaveLength(3);
    expect(results[0].message).toBe("first");
    expect(results[1].message).toBe("second");
    expect(results[2].message).toBe("third");
  });
});

describe("DiagnosticDB findings and artifacts (US-006)", () => {
  let db: DiagnosticDB;
  let internal: import("better-sqlite3").Database;

  beforeEach(() => {
    db = makeDb();
    internal = (db as unknown as { db: import("better-sqlite3").Database }).db;
  });

  afterEach(() => {
    db.close();
  });

  it("getFindings(runId) returns all evidence records for a run", () => {
    internal
      .prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)")
      .run("e1", "run-A", "L3", "IP check", "ok");
    internal
      .prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)")
      .run("e2", "run-B", "L4", "TCP check", "warn");

    const results = db.getFindings("run-A");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "e1", runId: "run-A", osiLayer: "L3" });
  });

  it("getFindingsByLayer(runId, layer) filters by osi_layer", () => {
    internal
      .prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)")
      .run("e1", "run-A", "L3", "IP check", "ok");
    internal
      .prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)")
      .run("e2", "run-A", "L4", "TCP check", "warn");

    const results = db.getFindingsByLayer("run-A", "L3");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "e1", osiLayer: "L3" });
  });

  it("getArtifacts(runId) returns all artifacts for a run", () => {
    internal
      .prepare("INSERT INTO artifacts(id, run_id, artifact_type, hash, size_bytes, diff_status) VALUES (?,?,?,?,?,?)")
      .run("a1", "run-A", "pcap", "abc123", 512, "same");
    internal
      .prepare("INSERT INTO artifacts(id, run_id, artifact_type, hash, size_bytes, diff_status) VALUES (?,?,?,?,?,?)")
      .run("a2", "run-B", "log", "def456", 256, "changed");

    const results = db.getArtifacts("run-A");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "a1", runId: "run-A", artifactType: "pcap" });
  });

  it("getArtifactsByType(runId, type) filters by artifact_type", () => {
    internal
      .prepare("INSERT INTO artifacts(id, run_id, artifact_type, hash, size_bytes, diff_status) VALUES (?,?,?,?,?,?)")
      .run("a1", "run-A", "pcap", "abc123", 512, "same");
    internal
      .prepare("INSERT INTO artifacts(id, run_id, artifact_type, hash, size_bytes, diff_status) VALUES (?,?,?,?,?,?)")
      .run("a2", "run-A", "log", "def456", 256, "changed");

    const results = db.getArtifactsByType("run-A", "pcap");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "a1", artifactType: "pcap" });
  });
});

describe("DiagnosticDB run management", () => {
  let db: DiagnosticDB;
  let internal: import("better-sqlite3").Database;

  beforeEach(() => {
    db = makeDb();
    internal = (db as unknown as { db: import("better-sqlite3").Database }).db;
  });

  afterEach(() => {
    db.close();
  });

  it("listRuns() returns all runs when no host filter", () => {
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("r1", "host-a", "2026-01-01T00:00:00Z", null, "success");
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("r2", "host-b", "2026-01-02T00:00:00Z", null, "running");

    expect(db.listRuns()).toHaveLength(2);
  });

  it("listRuns(hostPath) filters runs by host", () => {
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("r1", "host-a", "2026-01-01T00:00:00Z", null, "success");
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("r2", "host-b", "2026-01-02T00:00:00Z", null, "running");

    const results = db.listRuns("host-a");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ id: "r1", host: "host-a" });
  });

  it("getRun(runId) returns the matching run", () => {
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("r1", "host-a", "2026-01-01T00:00:00Z", null, "running");

    const run = db.getRun("r1");
    expect(run).toBeDefined();
    expect(run).toMatchObject({ id: "r1", host: "host-a", status: "running" });
  });

  it("getRun(runId) returns undefined for unknown id", () => {
    expect(db.getRun("no-such-id")).toBeUndefined();
  });

  it("insertRun() persists a new run", () => {
    db.insertRun({ id: "r-new", host: "host-c", startedAt: "2026-01-03T00:00:00Z", status: "running" });
    const run = db.getRun("r-new");
    expect(run).toMatchObject({ id: "r-new", host: "host-c", status: "running" });
  });

  it("updateRunStatus() updates status for non-terminal state", () => {
    db.insertRun({ id: "r-upd", host: "host-d", startedAt: "2026-01-04T00:00:00Z", status: "running" });
    db.updateRunStatus("r-upd", "running");
    const run = db.getRun("r-upd");
    expect(run?.status).toBe("running");
    expect(run?.endedAt).toBeUndefined();
  });

  it("updateRunStatus() sets ended_at for terminal status", () => {
    db.insertRun({ id: "r-fin", host: "host-e", startedAt: "2026-01-05T00:00:00Z", status: "running" });
    db.updateRunStatus("r-fin", "success", "2026-01-05T01:00:00Z");
    const run = db.getRun("r-fin");
    expect(run?.status).toBe("success");
    expect(run?.endedAt).toBe("2026-01-05T01:00:00Z");
  });

  it("softDeleteRun() hides run from listRuns and getRun", () => {
    db.insertRun({ id: "r-del", host: "host-f", startedAt: "2026-01-06T00:00:00Z", status: "running" });
    db.softDeleteRun("r-del", "2026-01-06T02:00:00Z");
    expect(db.getRun("r-del")).toBeUndefined();
    const runs = db.listRuns();
    expect(runs.find((r) => r.id === "r-del")).toBeUndefined();
  });

  it("softDeleteRun() sets deleted_at without removing the row", () => {
    db.insertRun({ id: "r-soft", host: "host-g", startedAt: "2026-01-07T00:00:00Z", status: "running" });
    db.softDeleteRun("r-soft", "2026-01-07T03:00:00Z");
    const internal = (db as unknown as { db: import("better-sqlite3").Database }).db;
    const row = internal.prepare("SELECT deleted_at FROM runs WHERE id = 'r-soft'").get() as Record<string, unknown> | undefined;
    expect(row).toBeDefined();
    expect(row?.["deleted_at"]).toBe("2026-01-07T03:00:00Z");
  });
});

describe("DiagnosticDB token ledger and cost queries (US-007)", () => {
  let db: DiagnosticDB;
  let internal: import("better-sqlite3").Database;

  beforeEach(() => {
    db = makeDb();
    internal = (db as unknown as { db: import("better-sqlite3").Database }).db;
  });

  afterEach(() => {
    db.close();
  });

  it("getTokenLedger(runId) returns all token metrics for a run", () => {
    internal
      .prepare(
        "INSERT INTO token_metrics(run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd) VALUES (?,?,?,?,?,?)"
      )
      .run("run-A", "gpt-4", 100, 50, 150, 0.003);
    internal
      .prepare(
        "INSERT INTO token_metrics(run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd) VALUES (?,?,?,?,?,?)"
      )
      .run("run-B", "gpt-4", 200, 100, 300, 0.006);

    const results = db.getTokenLedger("run-A");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ runId: "run-A", model: "gpt-4", totalTokens: 150, costUsd: 0.003 });
  });

  it("getTokenLedger(runId) coerces null cost_usd to undefined", () => {
    internal
      .prepare(
        "INSERT INTO token_metrics(run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd) VALUES (?,?,?,?,?,?)"
      )
      .run("run-C", "claude-3", 80, 40, 120, null);

    const results = db.getTokenLedger("run-C");
    expect(results).toHaveLength(1);
    expect(results[0].costUsd).toBeUndefined();
  });

  it("getCostByRun(runId) aggregates cost excluding NULL cost_usd rows", () => {
    internal
      .prepare(
        "INSERT INTO token_metrics(run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd) VALUES (?,?,?,?,?,?)"
      )
      .run("run-A", "gpt-4", 100, 50, 150, 0.003);
    // NULL cost_usd row — should be excluded from totals
    internal
      .prepare(
        "INSERT INTO token_metrics(run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd) VALUES (?,?,?,?,?,?)"
      )
      .run("run-A", "gpt-4", 200, 100, 300, null);

    const results = db.getCostByRun("run-A");
    // Only the non-NULL row is counted
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ runId: "run-A", model: "gpt-4", totalCostUsd: 0.003, totalTokens: 150 });
  });

  it("getTokenTrend(days) aggregates token metrics by day and model", () => {
    // Insert a run with a recent started_at
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("trend-run", "host-a", new Date().toISOString(), null, "success");
    internal
      .prepare(
        "INSERT INTO token_metrics(run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd) VALUES (?,?,?,?,?,?)"
      )
      .run("trend-run", "gpt-4", 100, 50, 150, 0.003);

    const results = db.getTokenTrend(7);
    expect(results.length).toBeGreaterThanOrEqual(1);
    const entry = results.find((r) => r.model === "gpt-4");
    expect(entry).toBeDefined();
    expect(entry?.totalTokens).toBeGreaterThanOrEqual(150);
  });
});

describe("DiagnosticDB cross-run drift and comparison (US-008)", () => {
  let db: DiagnosticDB;
  let internal: import("better-sqlite3").Database;

  beforeEach(() => {
    db = makeDb();
    internal = (db as unknown as { db: import("better-sqlite3").Database }).db;
  });

  afterEach(() => {
    db.close();
  });

  it("getDriftHistory(hostPath) returns drift records for a host, excluding artifact dimensions", () => {
    internal
      .prepare("INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?,?,?,?,?)")
      .run("run-1", "host-x", "2026-01-01T00:00:00Z", null, "success");
    // routing dimension — should be included
    internal
      .prepare("INSERT INTO drift_history(baseline_run_id, compared_run_id, dimension, summary, changed) VALUES (?,?,?,?,?)")
      .run("run-0", "run-1", "routing", "route changed", 1);
    // artifact dimension — should be excluded
    internal
      .prepare("INSERT INTO drift_history(baseline_run_id, compared_run_id, dimension, summary, changed) VALUES (?,?,?,?,?)")
      .run("run-0", "run-1", "artifact", "artifact changed", 0);

    const results = db.getDriftHistory("host-x");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ dimension: "routing", changed: true });
  });

  it("compareRuns(runIdA, runIdB) identifies added, removed, unchanged, and changed evidence", () => {
    // run-A has L3/IP (ok) and L4/TCP (ok)
    internal.prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)").run("e1", "run-A", "L3", "IP check", "ok");
    internal.prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)").run("e2", "run-A", "L4", "TCP check", "ok");
    // run-B has L3/IP (warn — changed), L5/Session (ok — added); L4/TCP removed
    internal.prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)").run("e3", "run-B", "L3", "IP check", "warn");
    internal.prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)").run("e4", "run-B", "L5", "Session check", "ok");

    const results = db.compareRuns("run-A", "run-B");
    const byTitle = Object.fromEntries(results.map((r) => [r.title, r]));

    expect(byTitle["IP check"]?.comparison).toBe("changed");
    expect(byTitle["TCP check"]?.comparison).toBe("removed");
    expect(byTitle["Session check"]?.comparison).toBe("added");
  });

  it("getOSIBlockingChain(runId) returns the lowest blocked or failed layer", () => {
    internal.prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)").run("e1", "run-A", "L3", "IP check", "ok");
    internal.prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)").run("e2", "run-A", "L5", "Session check", "error");
    internal.prepare("INSERT INTO evidence_records(id, run_id, osi_layer, title, status) VALUES (?,?,?,?,?)").run("e3", "run-A", "L4", "TCP check", "warn");

    const result = db.getOSIBlockingChain("run-A");
    expect(result).toBeDefined();
    // L4 sorts before L5 alphabetically, and both are error/warn — L4 is lowest
    expect(result?.osiLayer).toBe("L4");
    expect(result?.status).toBe("warn");
  });
});
