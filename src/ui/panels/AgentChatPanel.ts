interface AgentPanelContext {
  selectedRunId: string | null;
  selectedHost: string;
  notes: string;
}

export class AgentChatPanel {
  public render(context: AgentPanelContext): HTMLElement {
    const section = document.createElement("section");
    section.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Agent Chat";

    const status = document.createElement("p");
    status.textContent = context.selectedRunId
      ? `Context ready for ${context.selectedRunId}. Host filter: ${context.selectedHost || "none"}.`
      : "Select a run to start an operator handoff.";

    const notes = document.createElement("pre");
    notes.textContent = context.notes || "No operator notes captured.";
    notes.style.whiteSpace = "pre-wrap";

    section.append(title, status, notes);
    return section;
  }
}
