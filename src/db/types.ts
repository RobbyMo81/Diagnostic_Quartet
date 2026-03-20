export type RunStatus = "success" | "failed" | "running" | "unknown";

export interface Run {
  id: string;
  host: string;
  startedAt: string;
  endedAt?: string;
  status: RunStatus;
}

export interface EvidenceRecord {
  id: string;
  runId: string;
  osiLayer: string;
  title: string;
  status: "ok" | "warn" | "error";
  details?: string;
}

export interface ArtifactRecord {
  id: string;
  runId: string;
  artifactType: string;
  hash: string;
  sizeBytes: number;
  diffStatus: "same" | "changed" | "missing";
}

export interface DriftRecord {
  baselineRunId: string;
  comparedRunId: string;
  dimension: string;
  summary: string;
  changed: boolean;
}

export interface TokenMetric {
  runId: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd?: number;
}

export interface JournalEntry {
  runId: string;
  timestamp: string;
  message: string;
  level: "info" | "warn" | "error";
}

export interface TokenTrendEntry {
  day: string;
  model: string;
  totalTokens: number;
  totalCostUsd: number;
}

export interface CostByRunEntry {
  runId: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  totalCostUsd: number;
}
