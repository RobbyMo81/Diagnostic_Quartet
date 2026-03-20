import type { EvidenceRecord } from "../../db/types";

export class TrioView {
  public render(runId: string | null, findings: EvidenceRecord[] | null): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Trio View";
    panel.append(title);

    if (!runId) {
      const placeholder = document.createElement("p");
      placeholder.textContent = "Select a run to inspect evidence records.";
      panel.append(placeholder);
      return panel;
    }

    if (!findings || findings.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = `No evidence records for run ${runId}.`;
      panel.append(empty);
      return panel;
    }

    // Group by OSI layer
    const byLayer = new Map<string, EvidenceRecord[]>();
    for (const f of findings) {
      const group = byLayer.get(f.osiLayer) ?? [];
      group.push(f);
      byLayer.set(f.osiLayer, group);
    }

    for (const [layer, records] of byLayer) {
      const section = document.createElement("div");
      section.style.marginBottom = "10px";

      const layerHeader = document.createElement("strong");
      layerHeader.textContent = `Layer ${layer}`;
      section.append(layerHeader);

      const ul = document.createElement("ul");
      ul.style.margin = "4px 0 0 0";
      ul.style.paddingLeft = "18px";

      for (const r of records) {
        const li = document.createElement("li");
        li.style.fontSize = "13px";
        const statusLabel = r.status === "error" ? "✗" : r.status === "warn" ? "⚠" : "✓";
        li.textContent = `${statusLabel} ${r.title}`;
        if (r.details) li.title = r.details;
        ul.append(li);
      }

      section.append(ul);
      panel.append(section);
    }

    return panel;
  }
}
