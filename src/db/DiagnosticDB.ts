import Database from "better-sqlite3";

import type {
  ArtifactRecord,
  ComparisonStatus,
  CostByRunEntry,
  DriftRecord,
  EvidenceRecord,
  JournalEntry,
  OSIBlockingEntry,
  Run,
  RunComparisonEntry,
  RunStatus,
  TokenMetric,
  TokenTrendEntry
} from "./types";

import { QUERIES } from "./queries";
import { DatabaseMigrationStore, MigrationRunner } from "./migrations";

export interface DiagnosticDBOptions {
  path: string;
}

export class DiagnosticDB {
  public readonly path: string;
  private db: Database.Database | null = null;

  public constructor(options: DiagnosticDBOptions) {
    this.path = options.path;
  }

  public open(): this {
    this.db = new Database(this.path, { readonly: false });
    new MigrationRunner().applyPending(new DatabaseMigrationStore(this.db));
    return this;
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  public isOpen(): boolean {
    return this.db !== null && this.db.open;
  }

  public getRuns(): Run[] {
    const stmt = this.connection().prepare(QUERIES.runs);
    return (stmt.all() as Array<Record<string, unknown>>).map(rowToRun);
  }

  public listRuns(hostPath?: string): Run[] {
    if (hostPath !== undefined) {
      const stmt = this.connection().prepare(QUERIES.runsByHost);
      return (stmt.all(hostPath) as Array<Record<string, unknown>>).map(rowToRun);
    }
    const stmt = this.connection().prepare(QUERIES.runs);
    return (stmt.all() as Array<Record<string, unknown>>).map(rowToRun);
  }

  public getRun(runId: string): Run | undefined {
    const stmt = this.connection().prepare(QUERIES.runById);
    const row = stmt.get(runId) as Record<string, unknown> | undefined;
    return row ? rowToRun(row) : undefined;
  }

  public insertRun(run: Run): void {
    const stmt = this.connection().prepare(QUERIES.insertRun);
    stmt.run(run.id, run.host, run.startedAt, run.endedAt ?? null, run.status);
  }

  public updateRunStatus(runId: string, status: RunStatus, finishedAt?: string): void {
    const TERMINAL_STATUSES: RunStatus[] = ["success", "failed"];
    const endedAt = TERMINAL_STATUSES.includes(status) ? (finishedAt ?? new Date().toISOString()) : null;
    const stmt = this.connection().prepare(QUERIES.updateRunStatus);
    stmt.run(status, endedAt, runId);
  }

  public softDeleteRun(runId: string, deletedAt?: string): void {
    const ts = deletedAt ?? new Date().toISOString();
    const stmt = this.connection().prepare(QUERIES.softDeleteRun);
    stmt.run(ts, runId);
  }

  public getEvidenceByRun(runId: string): EvidenceRecord[] {
    const stmt = this.connection().prepare(QUERIES.evidenceByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToEvidence);
  }

  public getFindings(runId: string): EvidenceRecord[] {
    const stmt = this.connection().prepare(QUERIES.evidenceByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToEvidence);
  }

  public getFindingsByLayer(runId: string, layer: string): EvidenceRecord[] {
    const stmt = this.connection().prepare(QUERIES.evidenceByRunAndLayer);
    return (stmt.all(runId, layer) as Array<Record<string, unknown>>).map(rowToEvidence);
  }

  public getArtifactsByRun(runId: string): ArtifactRecord[] {
    const stmt = this.connection().prepare(QUERIES.artifactsByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToArtifact);
  }

  public getArtifacts(runId: string): ArtifactRecord[] {
    const stmt = this.connection().prepare(QUERIES.artifactsByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToArtifact);
  }

  public getArtifactsByType(runId: string, type: string): ArtifactRecord[] {
    const stmt = this.connection().prepare(QUERIES.artifactsByRunAndType);
    return (stmt.all(runId, type) as Array<Record<string, unknown>>).map(rowToArtifact);
  }

  public getDriftHistory(hostPath: string): DriftRecord[] {
    const stmt = this.connection().prepare(QUERIES.driftHistoryByHost);
    return (stmt.all(hostPath) as Array<Record<string, unknown>>).map(rowToDrift);
  }

  public compareRuns(runIdA: string, runIdB: string): RunComparisonEntry[] {
    const evidA = this.getFindings(runIdA);
    const evidB = this.getFindings(runIdB);

    const mapA = new Map<string, EvidenceRecord["status"]>();
    for (const e of evidA) mapA.set(JSON.stringify([e.osiLayer, e.title]), e.status);

    const mapB = new Map<string, EvidenceRecord["status"]>();
    for (const e of evidB) mapB.set(JSON.stringify([e.osiLayer, e.title]), e.status);

    const allKeys = new Set([...mapA.keys(), ...mapB.keys()]);
    const result: RunComparisonEntry[] = [];

    for (const key of allKeys) {
      const [osiLayer, title] = JSON.parse(key) as [string, string];
      const statusA = mapA.get(key);
      const statusB = mapB.get(key);

      let comparison: ComparisonStatus;
      if (statusA !== undefined && statusB === undefined) {
        comparison = "removed";
      } else if (statusA === undefined && statusB !== undefined) {
        comparison = "added";
      } else if (statusA === statusB) {
        comparison = "unchanged";
      } else {
        comparison = "changed";
      }

      result.push({ osiLayer, title, statusA, statusB, comparison });
    }

    return result;
  }

  public getOSIBlockingChain(runId: string): OSIBlockingEntry | undefined {
    const stmt = this.connection().prepare(QUERIES.osiBlockingChain);
    const row = stmt.get(runId) as Record<string, unknown> | undefined;
    if (!row) return undefined;
    return {
      osiLayer: row["osi_layer"] as string,
      title: row["title"] as string,
      status: row["status"] as "warn" | "error"
    };
  }

  public getTokenMetricsByRun(runId: string): TokenMetric[] {
    const stmt = this.connection().prepare(QUERIES.tokenMetricsByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToTokenMetric);
  }

  public getTokenLedger(runId: string): TokenMetric[] {
    const stmt = this.connection().prepare(QUERIES.tokenLedgerByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToTokenMetric);
  }

  public getTokenTrend(days: number): TokenTrendEntry[] {
    const stmt = this.connection().prepare(QUERIES.tokenTrendDays);
    return (stmt.all(days) as Array<Record<string, unknown>>).map(rowToTokenTrendEntry);
  }

  public getCostByRun(runId: string): CostByRunEntry[] {
    const stmt = this.connection().prepare(QUERIES.costByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToCostByRunEntry);
  }

  public getJournalEntries(runId: string): JournalEntry[] {
    const stmt = this.connection().prepare(QUERIES.journalByRun);
    return (stmt.all(runId) as Array<Record<string, unknown>>).map(rowToJournalEntry);
  }

  private connection(): Database.Database {
    if (!this.db || !this.db.open) {
      throw new Error("DiagnosticDB is not open. Call open() before querying.");
    }
    return this.db;
  }
}

function rowToRun(row: Record<string, unknown>): Run {
  return {
    id: row["id"] as string,
    host: row["host"] as string,
    startedAt: row["started_at"] as string,
    endedAt: (row["ended_at"] as string | null) ?? undefined,
    status: row["status"] as Run["status"],
    deletedAt: (row["deleted_at"] as string | null) ?? undefined
  };
}

function rowToEvidence(row: Record<string, unknown>): EvidenceRecord {
  return {
    id: row["id"] as string,
    runId: row["run_id"] as string,
    osiLayer: row["osi_layer"] as string,
    title: row["title"] as string,
    status: row["status"] as EvidenceRecord["status"],
    details: row["details"] as string | undefined
  };
}

function rowToArtifact(row: Record<string, unknown>): ArtifactRecord {
  return {
    id: row["id"] as string,
    runId: row["run_id"] as string,
    artifactType: row["artifact_type"] as string,
    hash: row["hash"] as string,
    sizeBytes: row["size_bytes"] as number,
    diffStatus: row["diff_status"] as ArtifactRecord["diffStatus"]
  };
}

function rowToDrift(row: Record<string, unknown>): DriftRecord {
  return {
    baselineRunId: row["baseline_run_id"] as string,
    comparedRunId: row["compared_run_id"] as string,
    dimension: row["dimension"] as string,
    summary: row["summary"] as string,
    changed: Boolean(row["changed"])
  };
}

function rowToTokenMetric(row: Record<string, unknown>): TokenMetric {
  return {
    runId: row["run_id"] as string,
    model: row["model"] as string,
    promptTokens: row["prompt_tokens"] as number,
    completionTokens: row["completion_tokens"] as number,
    totalTokens: row["total_tokens"] as number,
    costUsd: (row["cost_usd"] as number | null) ?? undefined
  };
}

function rowToTokenTrendEntry(row: Record<string, unknown>): TokenTrendEntry {
  return {
    day: row["day"] as string,
    model: row["model"] as string,
    totalTokens: row["total_tokens"] as number,
    totalCostUsd: row["total_cost_usd"] as number
  };
}

function rowToCostByRunEntry(row: Record<string, unknown>): CostByRunEntry {
  return {
    runId: row["run_id"] as string,
    model: row["model"] as string,
    promptTokens: row["prompt_tokens"] as number,
    completionTokens: row["completion_tokens"] as number,
    totalTokens: row["total_tokens"] as number,
    totalCostUsd: row["total_cost_usd"] as number
  };
}

function rowToJournalEntry(row: Record<string, unknown>): JournalEntry {
  return {
    runId: row["run_id"] as string,
    timestamp: row["timestamp"] as string,
    message: row["message"] as string,
    level: row["level"] as JournalEntry["level"]
  };
}
