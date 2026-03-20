export const QUERY_KEYS = {
  runs: "runs",
  runsByHost: "runsByHost",
  runById: "runById",
  insertRun: "insertRun",
  updateRunStatus: "updateRunStatus",
  evidenceByRun: "evidenceByRun",
  evidenceByRunAndLayer: "evidenceByRunAndLayer",
  artifactsByRun: "artifactsByRun",
  artifactsByRunAndType: "artifactsByRunAndType",
  driftHistory: "driftHistory",
  tokenMetricsByRun: "tokenMetricsByRun",
  journalByRun: "journalByRun"
} as const;

export type QueryKey = (typeof QUERY_KEYS)[keyof typeof QUERY_KEYS];

export const QUERIES: Record<QueryKey, string> = {
  runs: "SELECT id, host, started_at, ended_at, status FROM runs ORDER BY started_at DESC",
  runsByHost:
    "SELECT id, host, started_at, ended_at, status FROM runs WHERE host = ? ORDER BY started_at DESC",
  runById: "SELECT id, host, started_at, ended_at, status FROM runs WHERE id = ?",
  insertRun:
    "INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?, ?, ?, ?, ?)",
  updateRunStatus: "UPDATE runs SET status = ?, ended_at = ? WHERE id = ?",
  evidenceByRun:
    "SELECT id, run_id, osi_layer, title, status, details FROM evidence_records WHERE run_id = ?",
  evidenceByRunAndLayer:
    "SELECT id, run_id, osi_layer, title, status, details FROM evidence_records WHERE run_id = ? AND osi_layer = ?",
  artifactsByRun:
    "SELECT id, run_id, artifact_type, hash, size_bytes, diff_status FROM artifacts WHERE run_id = ?",
  artifactsByRunAndType:
    "SELECT id, run_id, artifact_type, hash, size_bytes, diff_status FROM artifacts WHERE run_id = ? AND artifact_type = ?",
  driftHistory:
    "SELECT baseline_run_id, compared_run_id, dimension, summary, changed FROM drift_history WHERE compared_run_id = ?",
  tokenMetricsByRun:
    "SELECT run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd FROM token_metrics WHERE run_id = ?",
  journalByRun:
    "SELECT run_id, timestamp, message, level FROM journal_entries WHERE run_id = ? ORDER BY timestamp DESC"
};
