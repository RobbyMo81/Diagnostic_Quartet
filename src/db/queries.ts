export const QUERY_KEYS = {
  runs: "runs",
  runsByHost: "runsByHost",
  runById: "runById",
  insertRun: "insertRun",
  updateRunStatus: "updateRunStatus",
  softDeleteRun: "softDeleteRun",
  evidenceByRun: "evidenceByRun",
  evidenceByRunAndLayer: "evidenceByRunAndLayer",
  artifactsByRun: "artifactsByRun",
  artifactsByRunAndType: "artifactsByRunAndType",
  driftHistory: "driftHistory",
  driftHistoryByHost: "driftHistoryByHost",
  osiBlockingChain: "osiBlockingChain",
  tokenMetricsByRun: "tokenMetricsByRun",
  tokenLedgerByRun: "tokenLedgerByRun",
  tokenTrendDays: "tokenTrendDays",
  costByRun: "costByRun",
  journalByRun: "journalByRun"
} as const;

export type QueryKey = (typeof QUERY_KEYS)[keyof typeof QUERY_KEYS];

export const QUERIES: Record<QueryKey, string> = {
  runs: "SELECT id, host, started_at, ended_at, status, deleted_at FROM runs WHERE deleted_at IS NULL ORDER BY started_at DESC",
  runsByHost:
    "SELECT id, host, started_at, ended_at, status, deleted_at FROM runs WHERE host = ? AND deleted_at IS NULL ORDER BY started_at DESC",
  runById: "SELECT id, host, started_at, ended_at, status, deleted_at FROM runs WHERE id = ? AND deleted_at IS NULL",
  insertRun:
    "INSERT INTO runs(id, host, started_at, ended_at, status) VALUES (?, ?, ?, ?, ?)",
  updateRunStatus: "UPDATE runs SET status = ?, ended_at = ? WHERE id = ?",
  softDeleteRun: "UPDATE runs SET deleted_at = ? WHERE id = ?",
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
  driftHistoryByHost: [
    "SELECT dh.baseline_run_id, dh.compared_run_id, dh.dimension, dh.summary, dh.changed",
    "FROM drift_history dh",
    "JOIN runs r ON dh.compared_run_id = r.id",
    "WHERE r.host = ? AND dh.dimension != 'artifact'",
    "ORDER BY r.started_at DESC"
  ].join(" "),
  osiBlockingChain: [
    "SELECT osi_layer, title, status FROM evidence_records",
    "WHERE run_id = ? AND status IN ('error', 'warn')",
    "ORDER BY osi_layer ASC LIMIT 1"
  ].join(" "),
  tokenMetricsByRun:
    "SELECT run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd FROM token_metrics WHERE run_id = ?",
  tokenLedgerByRun:
    "SELECT run_id, model, prompt_tokens, completion_tokens, total_tokens, cost_usd FROM token_metrics WHERE run_id = ?",
  tokenTrendDays: [
    "SELECT date(r.started_at) AS day, t.model,",
    "  SUM(t.total_tokens) AS total_tokens,",
    "  SUM(CASE WHEN t.cost_usd IS NOT NULL THEN t.cost_usd ELSE 0 END) AS total_cost_usd",
    "FROM token_metrics t",
    "JOIN runs r ON t.run_id = r.id",
    "WHERE r.started_at >= date('now', '-' || CAST(? AS TEXT) || ' days')",
    "GROUP BY day, t.model",
    "ORDER BY day DESC"
  ].join(" "),
  costByRun: [
    "SELECT run_id, model,",
    "  SUM(prompt_tokens) AS prompt_tokens,",
    "  SUM(completion_tokens) AS completion_tokens,",
    "  SUM(total_tokens) AS total_tokens,",
    "  SUM(cost_usd) AS total_cost_usd",
    "FROM token_metrics",
    "WHERE run_id = ? AND cost_usd IS NOT NULL",
    "GROUP BY run_id, model"
  ].join(" "),
  journalByRun:
    "SELECT run_id, timestamp, message, level FROM journal_entries WHERE run_id = ? ORDER BY timestamp ASC"
};
