import type { Run, RunStatus } from "../../db/types";

const ALL_STATUSES: Array<RunStatus | ""> = ["", "success", "failed", "running", "unknown"];

interface RunFilters {
  host: string;
  dateFrom: string;
  dateTo: string;
  status: RunStatus | "";
}

export class RunSelector {
  private readonly onSelect: (runId: string) => void;
  private readonly onFilterChange: (() => void) | undefined;
  private filters: RunFilters = { host: "", dateFrom: "", dateTo: "", status: "" };

  public constructor(onSelect: (runId: string) => void, onFilterChange?: () => void) {
    this.onSelect = onSelect;
    this.onFilterChange = onFilterChange;
  }

  public render(runs: Run[]): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Run Selector";
    panel.append(title);

    panel.append(this.renderFilters());

    const filtered = this.applyFilters(runs);

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.textContent =
        runs.length === 0
          ? "No runs found. Set DIAGNOSTIC_DB_PATH to connect to the database."
          : "No runs match the current filters.";
      panel.append(empty);
      return panel;
    }

    const list = document.createElement("ul");
    list.style.listStyle = "none";
    list.style.padding = "0";
    list.style.margin = "0";

    for (const run of filtered) {
      const item = document.createElement("li");
      item.style.marginBottom = "6px";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${run.id} — ${run.host} (${run.status})`;
      btn.title = `Started: ${run.startedAt}`;
      btn.addEventListener("click", () => this.onSelect(run.id));

      item.append(btn);
      list.append(item);
    }

    panel.append(list);
    return panel;
  }

  private applyFilters(runs: Run[]): Run[] {
    let filtered = runs.filter((r) => {
      if (this.filters.host && !r.host.includes(this.filters.host)) return false;
      if (this.filters.status && r.status !== this.filters.status) return false;
      if (this.filters.dateFrom && r.startedAt.slice(0, 10) < this.filters.dateFrom) return false;
      if (this.filters.dateTo && r.startedAt.slice(0, 10) > this.filters.dateTo) return false;
      return true;
    });

    filtered = filtered.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    return filtered;
  }

  private renderFilters(): HTMLElement {
    const bar = document.createElement("div");
    bar.className = "run-filter-bar";
    bar.style.display = "flex";
    bar.style.gap = "8px";
    bar.style.flexWrap = "wrap";
    bar.style.marginBottom = "8px";

    const hostInput = document.createElement("input");
    hostInput.type = "text";
    hostInput.placeholder = "Filter by host";
    hostInput.value = this.filters.host;
    hostInput.title = "Host filter";
    hostInput.addEventListener("change", () => {
      this.filters.host = hostInput.value.trim();
      this.onFilterChange?.();
    });

    const dateFromInput = document.createElement("input");
    dateFromInput.type = "date";
    dateFromInput.value = this.filters.dateFrom;
    dateFromInput.title = "Start date (from)";
    dateFromInput.addEventListener("change", () => {
      this.filters.dateFrom = dateFromInput.value;
      this.onFilterChange?.();
    });

    const dateToInput = document.createElement("input");
    dateToInput.type = "date";
    dateToInput.value = this.filters.dateTo;
    dateToInput.title = "Start date (to)";
    dateToInput.addEventListener("change", () => {
      this.filters.dateTo = dateToInput.value;
      this.onFilterChange?.();
    });

    const statusSelect = document.createElement("select");
    statusSelect.title = "Status filter";
    for (const s of ALL_STATUSES) {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = s === "" ? "All statuses" : s;
      if (s === this.filters.status) opt.selected = true;
      statusSelect.append(opt);
    }
    statusSelect.addEventListener("change", () => {
      this.filters.status = statusSelect.value as RunStatus | "";
      this.onFilterChange?.();
    });

    bar.append(hostInput, dateFromInput, dateToInput, statusSelect);
    return bar;
  }
}
