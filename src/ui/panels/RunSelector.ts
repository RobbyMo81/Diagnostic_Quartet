import type { Run } from "../../db/types";

export class RunSelector {
  private readonly onSelect: (runId: string) => void;

  public constructor(onSelect: (runId: string) => void) {
    this.onSelect = onSelect;
  }

  public render(runs: Run[]): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Run Selector";

    panel.append(title);

    if (runs.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "No runs found. Set DIAGNOSTIC_DB_PATH to connect to the database.";
      panel.append(empty);
      return panel;
    }

    const list = document.createElement("ul");
    list.style.listStyle = "none";
    list.style.padding = "0";
    list.style.margin = "0";

    for (const run of runs) {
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
}
