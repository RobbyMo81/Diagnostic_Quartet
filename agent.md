# agent.md

## Purpose
This file enforces the maintenance of the Diagnostic Quartet for this repository:

- `ABD.md`
- `Architecture.md`
- `Script_Relations.md`
- `Engineering_Standards.md`

The quartet is living documentation. It must remain aligned with the repository as the system evolves.

---

## Agent Operating Rule
Before performing substantial enhancement, refactor, repair, migration, or boundary-changing work:

1. Read the quartet.
2. Determine which document(s) are affected by the proposed change.
3. Update the affected document(s) as part of the same change set.
4. Do not leave implementation reality ahead of documentation reality.

---

## Update Enforcement Matrix

### Update `ABD.md` when:
- repository structure changes
- major files move or are renamed
- entry points change
- new major directories or subsystems are added

### Update `Architecture.md` when:
- logical components change
- data boundaries change
- execution model changes
- storage/integration boundaries change

### Update `Script_Relations.md` when:
- module/service call paths change
- new endpoints, IPC channels, queues, or workers are introduced
- model/provider usage changes
- secret-consuming modules change
- memory/state flow changes

### Update `Engineering_Standards.md` when:
- lint/type/test/static-analysis policy changes
- CI gates change
- review/acceptance criteria change
- toolchain governance changes

---

## Pull Request / Change Checklist
For every substantial change, the contributor or agent should answer:

- Did this change alter the file/folder structure?
- Did this change alter logical component boundaries?
- Did this change alter runtime execution paths or dependencies?
- Did this change alter engineering gates or quality controls?
- Which quartet documents were updated as a result?
- If no quartet update was needed, why not?

---

## Refusal Rule
An agent should not claim a task is complete if system reality changed and the quartet was not reviewed for impact.

---

## Minimal Execution Pattern
1. Discover current repository state.
2. Read quartet.
3. Perform task.
4. Reconcile documentation impact.
5. Update affected quartet files.
6. Report both code changes and documentation changes.

---

## One-Line Rule
**If the system changes, the quartet must be reviewed; if the documented truth changes, the quartet must be updated.**
