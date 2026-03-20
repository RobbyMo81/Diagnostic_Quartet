import type { JournalEntry } from "../../db/types";

export class JournalTimeline {
  public render(runId: string | null, entries: JournalEntry[] | null): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Journal Timeline";
    panel.append(title);

    if (!runId) {
      const placeholder = document.createElement("p");
      placeholder.textContent = "Select a run to view journal timeline.";
      panel.append(placeholder);
      return panel;
    }

    if (!entries || entries.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = `No journal entries for run ${runId}.`;
      panel.append(empty);
      return panel;
    }

    const feed = document.createElement("ol");
    feed.style.margin = "0";
    feed.style.paddingLeft = "18px";
    feed.style.maxHeight = "320px";
    feed.style.overflowY = "auto";

    for (const entry of entries) {
      const item = document.createElement("li");
      item.style.marginBottom = "8px";
      item.style.fontSize = "13px";

      const timestamp = document.createElement("time");
      timestamp.dateTime = entry.timestamp;
      const date = new Date(entry.timestamp);
      timestamp.textContent = isNaN(date.getTime())
        ? entry.timestamp
        : date.toLocaleString();
      timestamp.style.color = "#666";
      timestamp.style.marginRight = "8px";

      const levelBadge = document.createElement("span");
      levelBadge.textContent = entry.level.toUpperCase();
      levelBadge.style.fontSize = "11px";
      levelBadge.style.fontWeight = "bold";
      levelBadge.style.marginRight = "8px";
      levelBadge.style.color =
        entry.level === "error" ? "#c0392b" : entry.level === "warn" ? "#e67e22" : "#2980b9";

      const msg = document.createElement("span");
      msg.textContent = entry.message;

      item.append(timestamp, levelBadge, msg);
      feed.append(item);
    }

    panel.append(feed);
    return panel;
  }
}
