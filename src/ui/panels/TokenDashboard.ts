import type { TokenMetric, TokenTrendEntry } from "../../db/types";

export class TokenDashboard {
  public render(
    runId: string | null,
    tokenLedger: TokenMetric[] | null,
    tokenTrend: TokenTrendEntry[] | null
  ): HTMLElement {
    const panel = document.createElement("section");
    panel.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Token Dashboard";
    panel.append(title);

    if (!runId) {
      const placeholder = document.createElement("p");
      placeholder.textContent = "Select a run to inspect token usage.";
      panel.append(placeholder);
      return panel;
    }

    // Run ledger
    const ledgerTitle = document.createElement("strong");
    ledgerTitle.textContent = "Token Ledger (this run)";
    ledgerTitle.style.display = "block";
    ledgerTitle.style.marginBottom = "6px";
    panel.append(ledgerTitle);

    if (!tokenLedger || tokenLedger.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "No token data for this run.";
      panel.append(empty);
    } else {
      const table = document.createElement("table");
      table.style.width = "100%";
      table.style.borderCollapse = "collapse";
      table.style.fontSize = "13px";
      table.style.marginBottom = "12px";

      const thead = document.createElement("thead");
      const hRow = document.createElement("tr");
      for (const label of ["Model", "Prompt", "Completion", "Total", "Cost (USD)"]) {
        const th = document.createElement("th");
        th.textContent = label;
        th.style.textAlign = "left";
        th.style.padding = "4px 8px";
        th.style.borderBottom = "1px solid #d7deea";
        hRow.append(th);
      }
      thead.append(hRow);
      table.append(thead);

      const tbody = document.createElement("tbody");
      for (const m of tokenLedger) {
        const row = document.createElement("tr");
        const costStr = m.costUsd !== undefined ? `$${m.costUsd.toFixed(4)}` : "—";
        for (const val of [m.model, String(m.promptTokens), String(m.completionTokens), String(m.totalTokens), costStr]) {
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
    }

    // 7-day trend
    const trendTitle = document.createElement("strong");
    trendTitle.textContent = "7-Day Token Trend";
    trendTitle.style.display = "block";
    trendTitle.style.marginBottom = "6px";
    panel.append(trendTitle);

    if (!tokenTrend || tokenTrend.length === 0) {
      const empty = document.createElement("p");
      empty.style.fontSize = "13px";
      empty.textContent = "No trend data available.";
      panel.append(empty);
    } else {
      const table = document.createElement("table");
      table.style.width = "100%";
      table.style.borderCollapse = "collapse";
      table.style.fontSize = "13px";

      const thead = document.createElement("thead");
      const hRow = document.createElement("tr");
      for (const label of ["Day", "Model", "Total Tokens", "Total Cost (USD)"]) {
        const th = document.createElement("th");
        th.textContent = label;
        th.style.textAlign = "left";
        th.style.padding = "4px 8px";
        th.style.borderBottom = "1px solid #d7deea";
        hRow.append(th);
      }
      thead.append(hRow);
      table.append(thead);

      const tbody = document.createElement("tbody");
      for (const t of tokenTrend) {
        const row = document.createElement("tr");
        for (const val of [t.day, t.model, String(t.totalTokens), `$${t.totalCostUsd.toFixed(4)}`]) {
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
    }

    return panel;
  }
}
