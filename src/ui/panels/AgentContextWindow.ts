interface AgentPanelContext {
  selectedRunId: string | null;
  selectedHost: string;
  notes: string;
}

export class AgentContextWindow {
  private savedNotes = "";

  public getSavedNotes(): string {
    return this.savedNotes;
  }

  public render(context: AgentPanelContext): HTMLElement {
    const section = document.createElement("section");
    section.className = "panel";

    const title = document.createElement("h2");
    title.textContent = "Agent Context";

    const summary = document.createElement("p");
    summary.textContent = context.selectedRunId
      ? `Run ${context.selectedRunId} on ${context.selectedHost || "all hosts"}`
      : "Select a run to provide agent context.";

    const notes = document.createElement("textarea");
    notes.rows = 5;
    notes.placeholder = "Operator notes for the current run";
    notes.value = this.savedNotes;
    notes.addEventListener("change", () => {
      this.savedNotes = notes.value.trim();
      document.querySelector("#app")?.dispatchEvent(new CustomEvent("duet-chat-updated"));
    });

    section.append(title, summary, notes);
    return section;
  }
}
