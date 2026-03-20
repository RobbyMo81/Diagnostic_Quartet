// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { RunSelector } from "../src/ui/panels/RunSelector";
import { QuartetView } from "../src/ui/panels/QuartetView";
import { TrioView } from "../src/ui/panels/TrioView";
import { DriftPanel } from "../src/ui/panels/DriftPanel";
import { TokenDashboard } from "../src/ui/panels/TokenDashboard";
import { JournalTimeline } from "../src/ui/panels/JournalTimeline";
import type {
  ArtifactRecord,
  DriftRecord,
  EvidenceRecord,
  JournalEntry,
  Run,
  TokenMetric,
  TokenTrendEntry
} from "../src/db/types";

// --- RunSelector ---
describe("RunSelector", () => {
  it("renders empty state when runs list is empty", () => {
    const selector = new RunSelector(() => {});
    const el = selector.render([]);
    expect(el.querySelector("p")?.textContent).toMatch(/No runs found/);
  });

  it("renders a button per run", () => {
    const runs: Run[] = [
      { id: "r1", host: "/host/a", startedAt: "2026-01-01T00:00:00Z", status: "success" },
      { id: "r2", host: "/host/b", startedAt: "2026-01-02T00:00:00Z", status: "failed" }
    ];
    const selector = new RunSelector(() => {});
    const el = selector.render(runs);
    const buttons = el.querySelectorAll("button");
    expect(buttons).toHaveLength(2);
    expect(buttons[0].textContent).toContain("r1");
    expect(buttons[1].textContent).toContain("r2");
  });

  it("calls onSelect with the run id when a button is clicked", () => {
    const selected: string[] = [];
    const runs: Run[] = [
      { id: "run-abc", host: "/h", startedAt: "2026-01-01T00:00:00Z", status: "running" }
    ];
    const selector = new RunSelector((id) => selected.push(id));
    const el = selector.render(runs);
    (el.querySelector("button") as HTMLButtonElement).click();
    expect(selected).toEqual(["run-abc"]);
  });
});

// --- QuartetView ---
describe("QuartetView", () => {
  const view = new QuartetView();

  it("renders placeholder when runId is null", () => {
    const el = view.render(null, null);
    expect(el.querySelector("p")?.textContent).toMatch(/Select a run/);
  });

  it("renders empty state when artifacts array is empty", () => {
    const el = view.render("r1", []);
    expect(el.querySelector("p")?.textContent).toMatch(/No artifacts/);
  });

  it("renders a table row per artifact", () => {
    const artifacts: ArtifactRecord[] = [
      { id: "a1", runId: "r1", artifactType: "log", hash: "abc123def456", sizeBytes: 1024, diffStatus: "same" },
      { id: "a2", runId: "r1", artifactType: "report", hash: "def456abc789", sizeBytes: 2048, diffStatus: "changed" }
    ];
    const el = view.render("r1", artifacts);
    const rows = el.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(2);
  });
});

// --- TrioView ---
describe("TrioView", () => {
  const view = new TrioView();

  it("renders placeholder when runId is null", () => {
    const el = view.render(null, null);
    expect(el.querySelector("p")?.textContent).toMatch(/Select a run/);
  });

  it("renders empty state when findings is empty", () => {
    const el = view.render("r1", []);
    expect(el.querySelector("p")?.textContent).toMatch(/No evidence/);
  });

  it("groups findings by OSI layer", () => {
    const findings: EvidenceRecord[] = [
      { id: "e1", runId: "r1", osiLayer: "3", title: "Route check", status: "ok" },
      { id: "e2", runId: "r1", osiLayer: "3", title: "BGP check", status: "warn" },
      { id: "e3", runId: "r1", osiLayer: "7", title: "HTTP check", status: "error" }
    ];
    const el = view.render("r1", findings);
    const sections = el.querySelectorAll("div");
    // Two unique layers (3 and 7) → two sections
    expect(sections.length).toBeGreaterThanOrEqual(2);
    const items = el.querySelectorAll("li");
    expect(items).toHaveLength(3);
  });
});

// --- DriftPanel ---
describe("DriftPanel", () => {
  const panel = new DriftPanel();

  it("renders placeholder when host is empty", () => {
    const el = panel.render("", null);
    expect(el.querySelector("p")?.textContent).toMatch(/Set a host/);
  });

  it("renders empty state when no drift records", () => {
    const el = panel.render("/myhost", []);
    expect(el.querySelector("p")?.textContent).toMatch(/No drift records/);
  });

  it("renders a table row per drift record", () => {
    const records: DriftRecord[] = [
      { baselineRunId: "r1", comparedRunId: "r2", dimension: "config", summary: "Changed", changed: true }
    ];
    const el = panel.render("/myhost", records);
    const rows = el.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(1);
  });
});

// --- TokenDashboard ---
describe("TokenDashboard", () => {
  const dashboard = new TokenDashboard();

  it("renders placeholder when runId is null", () => {
    const el = dashboard.render(null, null, null);
    expect(el.querySelector("p")?.textContent).toMatch(/Select a run/);
  });

  it("renders token ledger rows and trend rows", () => {
    const ledger: TokenMetric[] = [
      { runId: "r1", model: "claude-3", promptTokens: 100, completionTokens: 50, totalTokens: 150, costUsd: 0.001 }
    ];
    const trend: TokenTrendEntry[] = [
      { day: "2026-01-01", model: "claude-3", totalTokens: 500, totalCostUsd: 0.005 }
    ];
    const el = dashboard.render("r1", ledger, trend);
    const tables = el.querySelectorAll("table");
    expect(tables).toHaveLength(2);
    expect(el.querySelectorAll("table")[0].querySelectorAll("tbody tr")).toHaveLength(1);
    expect(el.querySelectorAll("table")[1].querySelectorAll("tbody tr")).toHaveLength(1);
  });
});

// --- JournalTimeline ---
describe("JournalTimeline", () => {
  const timeline = new JournalTimeline();

  it("renders placeholder when runId is null", () => {
    const el = timeline.render(null, null);
    expect(el.querySelector("p")?.textContent).toMatch(/Select a run/);
  });

  it("renders empty state when entries is empty", () => {
    const el = timeline.render("r1", []);
    expect(el.querySelector("p")?.textContent).toMatch(/No journal entries/);
  });

  it("renders one list item per journal entry", () => {
    const entries: JournalEntry[] = [
      { runId: "r1", timestamp: "2026-01-01T00:00:00Z", message: "Started", level: "info" },
      { runId: "r1", timestamp: "2026-01-01T00:01:00Z", message: "Warning occurred", level: "warn" },
      { runId: "r1", timestamp: "2026-01-01T00:02:00Z", message: "Failed", level: "error" }
    ];
    const el = timeline.render("r1", entries);
    const items = el.querySelectorAll("li");
    expect(items).toHaveLength(3);
  });

  it("displays the level badge for each entry", () => {
    const entries: JournalEntry[] = [
      { runId: "r1", timestamp: "2026-01-01T00:00:00Z", message: "ok", level: "info" }
    ];
    const el = timeline.render("r1", entries);
    const badge = el.querySelector("span");
    expect(badge?.textContent).toBe("INFO");
  });
});
