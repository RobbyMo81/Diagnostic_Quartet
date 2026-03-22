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
    // sorted descending by startedAt: r2 (2026-01-02) before r1 (2026-01-01)
    expect(buttons[0].textContent).toContain("r2");
    expect(buttons[1].textContent).toContain("r1");
  });

  it("calls onSelect with the run id when a button is clicked", () => {
    const selected: string[] = [];
    const runs: Run[] = [
      { id: "run-abc", host: "/h", startedAt: "2026-01-01T00:00:00Z", status: "running" }
    ];
    const selector = new RunSelector((id: string) => selected.push(id));
    const el = selector.render(runs);
    (el.querySelector("button") as HTMLButtonElement).click();
    expect(selected).toEqual(["run-abc"]);
  });

  it("renders filter controls (host, dateFrom, dateTo, status)", () => {
    const selector = new RunSelector(() => {});
    const runs: Run[] = [
      { id: "r1", host: "/host/a", startedAt: "2026-01-01T00:00:00Z", status: "success" }
    ];
    const el = selector.render(runs);
    expect(el.querySelector('input[type="text"]')).toBeTruthy();
    expect(el.querySelectorAll('input[type="date"]')).toHaveLength(2);
    expect(el.querySelector("select")).toBeTruthy();
  });

  it("filters by host substring", () => {
    const selector = new RunSelector(() => {});
    const runs: Run[] = [
      { id: "r1", host: "/host/alpha", startedAt: "2026-01-02T00:00:00Z", status: "success" },
      { id: "r2", host: "/host/beta", startedAt: "2026-01-01T00:00:00Z", status: "success" }
    ];
    const el = selector.render(runs);
    const hostInput = el.querySelector('input[type="text"]') as HTMLInputElement;
    hostInput.value = "alpha";
    hostInput.dispatchEvent(new Event("change"));
    const el2 = selector.render(runs);
    const buttons = el2.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toContain("r1");
  });

  it("filters by status", () => {
    const selector = new RunSelector(() => {});
    const runs: Run[] = [
      { id: "r1", host: "/h", startedAt: "2026-01-02T00:00:00Z", status: "success" },
      { id: "r2", host: "/h", startedAt: "2026-01-01T00:00:00Z", status: "failed" }
    ];
    const el = selector.render(runs);
    const select = el.querySelector("select") as HTMLSelectElement;
    select.value = "failed";
    select.dispatchEvent(new Event("change"));
    const el2 = selector.render(runs);
    const buttons = el2.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toContain("r2");
  });

  it("filters by date range", () => {
    const selector = new RunSelector(() => {});
    const runs: Run[] = [
      { id: "r1", host: "/h", startedAt: "2026-01-01T00:00:00Z", status: "success" },
      { id: "r2", host: "/h", startedAt: "2026-01-15T00:00:00Z", status: "success" },
      { id: "r3", host: "/h", startedAt: "2026-01-31T00:00:00Z", status: "success" }
    ];
    const el = selector.render(runs);
    const dateInputs = el.querySelectorAll('input[type="date"]') as NodeListOf<HTMLInputElement>;
    dateInputs[0].value = "2026-01-10";
    dateInputs[0].dispatchEvent(new Event("change"));
    dateInputs[1].value = "2026-01-20";
    dateInputs[1].dispatchEvent(new Event("change"));
    const el2 = selector.render(runs);
    const buttons = el2.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toContain("r2");
  });

  it("shows 'No runs match' when filters exclude all runs", () => {
    const selector = new RunSelector(() => {});
    const runs: Run[] = [
      { id: "r1", host: "/host/a", startedAt: "2026-01-01T00:00:00Z", status: "success" }
    ];
    const el = selector.render(runs);
    const select = el.querySelector("select") as HTMLSelectElement;
    select.value = "running";
    select.dispatchEvent(new Event("change"));
    const el2 = selector.render(runs);
    expect(el2.querySelector("p")?.textContent).toMatch(/No runs match/);
  });

  it("sorts filtered runs by startedAt descending", () => {
    const selector = new RunSelector(() => {});
    const runs: Run[] = [
      { id: "r1", host: "/h", startedAt: "2026-01-01T00:00:00Z", status: "success" },
      { id: "r3", host: "/h", startedAt: "2026-01-03T00:00:00Z", status: "success" },
      { id: "r2", host: "/h", startedAt: "2026-01-02T00:00:00Z", status: "success" }
    ];
    const el = selector.render(runs);
    const buttons = el.querySelectorAll("button");
    expect(buttons[0].textContent).toContain("r3");
    expect(buttons[1].textContent).toContain("r2");
    expect(buttons[2].textContent).toContain("r1");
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

  it("renders entries in the order provided (chronological from DB)", () => {
    const entries: JournalEntry[] = [
      { runId: "r1", timestamp: "2026-01-01T00:00:00Z", message: "first", level: "info" },
      { runId: "r1", timestamp: "2026-01-01T00:01:00Z", message: "second", level: "warn" },
      { runId: "r1", timestamp: "2026-01-01T00:02:00Z", message: "third", level: "error" }
    ];
    const el = timeline.render("r1", entries);
    const items = el.querySelectorAll("li");
    expect(items[0].textContent).toContain("first");
    expect(items[1].textContent).toContain("second");
    expect(items[2].textContent).toContain("third");
  });

  it("renders a readable timestamp using <time> element", () => {
    const entries: JournalEntry[] = [
      { runId: "r1", timestamp: "2026-01-01T00:00:00Z", message: "msg", level: "info" }
    ];
    const el = timeline.render("r1", entries);
    const timeEl = el.querySelector("time");
    expect(timeEl).toBeTruthy();
    expect(timeEl?.dateTime).toBe("2026-01-01T00:00:00Z");
  });

  it("handles long entries without breaking layout (scrollable container)", () => {
    const entries: JournalEntry[] = Array.from({ length: 50 }, (_, i) => ({
      runId: "r1",
      timestamp: `2026-01-01T00:${String(i).padStart(2, "0")}:00Z`,
      message: "x".repeat(200),
      level: "info" as const
    }));
    const el = timeline.render("r1", entries);
    const list = el.querySelector("ol");
    expect(list).toBeTruthy();
    expect(list?.style.overflowY).toBe("auto");
  });
});
