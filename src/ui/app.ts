import {
  fetchArtifacts,
  fetchDriftHistory,
  fetchFindings,
  fetchJournalEntries,
  fetchRuns,
  fetchTokenLedger,
  fetchTokenTrend
} from "./api";
import type {
  ArtifactRecord,
  DriftRecord,
  EvidenceRecord,
  JournalEntry,
  Run,
  TokenMetric,
  TokenTrendEntry
} from "./api";
import { AgentChatPanel } from "./panels/AgentChatPanel";
import { AgentContextWindow } from "./panels/AgentContextWindow";
import { DriftPanel } from "./panels/DriftPanel";
import { JournalTimeline } from "./panels/JournalTimeline";
import { QuartetView } from "./panels/QuartetView";
import { RunSelector } from "./panels/RunSelector";
import { TokenDashboard } from "./panels/TokenDashboard";
import { telemetryError, telemetryInfo, telemetryWarn } from "./telemetry";
import { TrioView } from "./panels/TrioView";

class App {
  private activeRunId: string | null = null;
  private selectedHost = "";

  private runs: Run[] = [];
  private artifacts: ArtifactRecord[] | null = null;
  private findings: EvidenceRecord[] | null = null;
  private driftHistory: DriftRecord[] | null = null;
  private tokenLedger: TokenMetric[] | null = null;
  private tokenTrend: TokenTrendEntry[] | null = null;
  private journalEntries: JournalEntry[] | null = null;

  private readonly runSelector = new RunSelector(
    (runId) => {
      void this.onRunSelected(runId);
    },
    () => {
      this.render();
    }
  );

  private readonly agentContextWindow = new AgentContextWindow();
  private readonly agentChatPanel = new AgentChatPanel();
  private readonly quartetView = new QuartetView();
  private readonly trioView = new TrioView();
  private readonly driftPanel = new DriftPanel();
  private readonly tokenDashboard = new TokenDashboard();
  private readonly journalTimeline = new JournalTimeline();

  public constructor() {
    const root = document.querySelector<HTMLElement>("#app");
    if (root) {
      root.addEventListener("duet-chat-updated", () => {
        this.render();
      });
    }
  }

  public mount(target: HTMLElement): void {
    this.render(target);
    telemetryInfo({
      event: "ui.mount",
      message: "Duet UI mounted"
    });
    void this.loadRuns();
  }

  private async loadRuns(): Promise<void> {
    try {
      this.runs = await fetchRuns(this.selectedHost || undefined);
      telemetryInfo({
        event: "runs.load.succeeded",
        message: "Loaded runs for selector",
        details: {
          selectedHost: this.selectedHost || null,
          runCount: this.runs.length
        }
      });
    } catch {
      this.runs = [];
      telemetryWarn({
        event: "runs.load.failed",
        message: "Failed to load runs; using empty list",
        details: {
          selectedHost: this.selectedHost || null
        }
      });
    }
    this.render();
  }

  private async onRunSelected(runId: string): Promise<void> {
    telemetryInfo({
      event: "run.selected",
      message: "Run selected in UI",
      details: { runId }
    });

    this.activeRunId = runId;
    this.artifacts = null;
    this.findings = null;
    this.driftHistory = null;
    this.tokenLedger = null;
    this.tokenTrend = null;
    this.journalEntries = null;
    this.render();

    try {
      const [artifacts, findings, driftHistory, tokenLedger, tokenTrend, journalEntries] =
        await Promise.all([
          fetchArtifacts(runId),
          fetchFindings(runId),
          fetchDriftHistory(this.selectedHost),
          fetchTokenLedger(runId),
          fetchTokenTrend(7),
          fetchJournalEntries(runId)
        ]);
      this.artifacts = artifacts;
      this.findings = findings;
      this.driftHistory = driftHistory;
      this.tokenLedger = tokenLedger;
      this.tokenTrend = tokenTrend;
      this.journalEntries = journalEntries;
      telemetryInfo({
        event: "panels.load.succeeded",
        message: "Loaded run panels",
        details: {
          runId,
          artifacts: artifacts.length,
          findings: findings.length,
          driftRows: driftHistory.length,
          tokenRows: tokenLedger.length,
          tokenTrendRows: tokenTrend.length,
          journalRows: journalEntries.length
        }
      });
    } catch (e) {
      console.error("[duet] Failed to load panel data:", e);
      telemetryError({
        event: "panels.load.failed",
        message: "Failed to load panel data",
        details: { runId },
        error: e
      });
    }
    this.render();
  }

  private render(target?: HTMLElement): void {
    const el = target ?? document.querySelector<HTMLElement>("#app");
    if (!el) throw new Error("Missing #app mount target");

    el.innerHTML = "";

    const context = {
      selectedRunId: this.activeRunId,
      selectedHost: this.selectedHost,
      notes: this.agentContextWindow.getSavedNotes()
    };

    el.append(
      this.renderHostFilter(),
      this.runSelector.render(this.runs),
      this.agentContextWindow.render(context),
      this.agentChatPanel.render(context),
      this.quartetView.render(this.activeRunId, this.artifacts),
      this.trioView.render(this.activeRunId, this.findings),
      this.driftPanel.render(this.selectedHost, this.driftHistory),
      this.tokenDashboard.render(this.activeRunId, this.tokenLedger, this.tokenTrend),
      this.journalTimeline.render(this.activeRunId, this.journalEntries)
    );
  }

  private renderHostFilter(): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Host Context";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Filter host path for context";
    input.value = this.selectedHost;
    input.addEventListener("change", () => {
      this.selectedHost = input.value.trim();
      telemetryInfo({
        event: "host.filter.changed",
        message: "Host filter changed",
        details: { selectedHost: this.selectedHost || null }
      });
      this.driftHistory = null;
      this.render();
      void this.loadRuns();
      if (this.activeRunId) {
        void this.reloadDrift();
      }
    });

    panel.append(title, input);
    return panel;
  }

  private async reloadDrift(): Promise<void> {
    try {
      this.driftHistory = await fetchDriftHistory(this.selectedHost);
      telemetryInfo({
        event: "drift.load.succeeded",
        message: "Drift history loaded",
        details: {
          selectedHost: this.selectedHost || null,
          driftRows: this.driftHistory.length
        }
      });
    } catch {
      this.driftHistory = [];
      telemetryWarn({
        event: "drift.load.failed",
        message: "Failed to load drift history; using empty list",
        details: {
          selectedHost: this.selectedHost || null
        }
      });
    }
    this.render();
  }
}

const app = new App();
const root = document.querySelector<HTMLElement>("#app");
if (!root) {
  throw new Error("Missing #app mount target");
}
app.mount(root);
