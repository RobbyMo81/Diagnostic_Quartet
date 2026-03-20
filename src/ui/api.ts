import type {
  ArtifactRecord,
  DriftRecord,
  EvidenceRecord,
  JournalEntry,
  Run,
  TokenMetric,
  TokenTrendEntry
} from "../db/types";

// Re-export types for panel consumers
export type {
  ArtifactRecord,
  DriftRecord,
  EvidenceRecord,
  JournalEntry,
  Run,
  TokenMetric,
  TokenTrendEntry
};

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchRuns(host?: string): Promise<Run[]> {
  const qs = host ? `?host=${encodeURIComponent(host)}` : "";
  return apiFetch<Run[]>(`/api/runs${qs}`);
}

export async function fetchArtifacts(runId: string): Promise<ArtifactRecord[]> {
  return apiFetch<ArtifactRecord[]>(`/api/runs/${encodeURIComponent(runId)}/artifacts`);
}

export async function fetchFindings(runId: string): Promise<EvidenceRecord[]> {
  return apiFetch<EvidenceRecord[]>(`/api/runs/${encodeURIComponent(runId)}/findings`);
}

export async function fetchDriftHistory(host: string): Promise<DriftRecord[]> {
  return apiFetch<DriftRecord[]>(`/api/drift?host=${encodeURIComponent(host)}`);
}

export async function fetchTokenLedger(runId: string): Promise<TokenMetric[]> {
  return apiFetch<TokenMetric[]>(`/api/runs/${encodeURIComponent(runId)}/tokens`);
}

export async function fetchTokenTrend(days = 7): Promise<TokenTrendEntry[]> {
  return apiFetch<TokenTrendEntry[]>(`/api/token-trend?days=${days}`);
}

export async function fetchJournalEntries(runId: string): Promise<JournalEntry[]> {
  return apiFetch<JournalEntry[]>(`/api/runs/${encodeURIComponent(runId)}/journal`);
}
