import type { DriftRecord } from "../../db/types";

export class DriftPanel {
  public render(selectedHost: string, driftHistory: DriftRecord[] | null): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Drift Panel";
    panel.append(title);

    if (!selectedHost) {
      const placeholder = document.createElement("p");
      placeholder.textContent = "Set a host filter to view drift history.";
      panel.append(placeholder);
      return panel;
    }

    if (!driftHistory || driftHistory.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = `No drift records for host "${selectedHost}".`;
      panel.append(empty);
      return panel;
    }

    const table = document.createElement("table");
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    table.style.fontSize = "13px";

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    for (const label of ["Baseline Run", "Compared Run", "Dimension", "Summary", "Changed"]) {
      const th = document.createElement("th");
      th.textContent = label;
      th.style.textAlign = "left";
      th.style.padding = "4px 8px";
      th.style.borderBottom = "1px solid #d7deea";
      headerRow.append(th);
    }
    thead.append(headerRow);
    table.append(thead);

    const tbody = document.createElement("tbody");
    for (const d of driftHistory) {
      const row = document.createElement("tr");
      for (const val of [d.baselineRunId, d.comparedRunId, d.dimension, d.summary, d.changed ? "Yes" : "No"]) {
        const td = document.createElement("td");
        td.textContent = val;
        td.style.padding = "4px 8px";
        td.style.borderBottom = "1px solid #eef0f4";
        row.append(td);
      }
      tbody.append(row);
    }
    table.append(tbody);
    panel.append(table);
    return panel;
  }
}
