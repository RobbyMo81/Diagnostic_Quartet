import type { ArtifactRecord } from "../../db/types";

export class QuartetView {
  public render(runId: string | null, artifacts: ArtifactRecord[] | null): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Quartet View";
    panel.append(title);

    if (!runId) {
      const placeholder = document.createElement("p");
      placeholder.textContent = "Select a run to view artifacts.";
      panel.append(placeholder);
      return panel;
    }

    if (!artifacts || artifacts.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = `No artifacts for run ${runId}.`;
      panel.append(empty);
      return panel;
    }

    const table = document.createElement("table");
    table.style.width = "100%";
    table.style.borderCollapse = "collapse";
    table.style.fontSize = "13px";

    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    for (const label of ["Type", "Hash", "Size (bytes)", "Diff"]) {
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
    for (const a of artifacts) {
      const row = document.createElement("tr");
      for (const val of [a.artifactType, a.hash.slice(0, 12) + "…", String(a.sizeBytes), a.diffStatus]) {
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
