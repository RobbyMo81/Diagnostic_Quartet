# Diagnostic_Quartet_Standard.md

## Goal
Establish a reusable, project-agnostic documentation and governance standard that can be applied to both new and pre-existing software repositories. The standard must enable rapid discovery, diagnosis, onboarding, refactoring, and controlled change by producing and maintaining a four-document diagnostic set:

- `ABD.md`
- `Architecture.md`
- `Script_Relations.md`
- `Engineering_Standards.md`

This standard is written as an **agent skill** so it can be executed repeatedly across many repositories with consistent outputs.

---

## Skill Name
**Diagnostic Quartet Standard**

## Skill Type
Repository discovery, technical documentation, and governance enforcement.

## Primary Outcome
For any target repository, the skill produces application-specific versions of:

1. `ABD.md` — physical implementation map
2. `Architecture.md` — logical design blueprint
3. `Script_Relations.md` — runtime topology and dependency map
4. `Engineering_Standards.md` — quality governance and assurance controls
5. `agent.md` — maintenance and enforcement instructions requiring the quartet to be updated during enhancements, repairs, refactors, and boundary changes

---

## Why This Standard Exists
Many repositories evolve without formal structure, governance, or as-built records. That leads to:

- slow diagnostics
- fragile refactors
- poor onboarding
- hidden dependency chains
- undocumented boundaries
- increased regression risk
- agent ambiguity during code analysis or implementation

The Diagnostic Quartet Standard exists to correct that condition by forcing **discovery first**, then producing a durable repository-specific documentation baseline.

---

## Applicability
This standard applies to:

- new repositories
- legacy repositories
- partially documented repositories
- single-language systems
- polyglot systems
- CLI tools
- services
- desktop apps
- agent-based systems
- local-first or cloud-connected systems

It is explicitly designed for reuse across multiple unrelated projects.

---

## Core Principle
**No diagnostic document should be written before repository discovery is performed.**

The first task is always an initial **discovery probe** that inspects the application and produces evidence about:

- file structure
- languages and runtimes
- entry points
- configs and manifests
- scripts and automation surfaces
- tests
- dependency files
- secrets/config surfaces
- storage surfaces
- likely service boundaries
- likely model/provider usage

That discovery output becomes evidence for drafting the quartet.

---

# 1. Diagnostic Quartet Definitions

## 1.1 ABD.md
**Focus:** Physical implementation  
**Primary Metric:** File/folder inventory and purpose

`ABD.md` documents what physically exists in the repository as implemented.

It should answer:
- What major directories exist?
- What do the major files do?
- Where are the entry points?
- Where are the bootstrap and orchestration surfaces?
- Where are the high-value diagnostic zones?

## 1.2 Architecture.md
**Focus:** Logical system design  
**Primary Metric:** Component boundaries and data flow

`Architecture.md` documents what the system is logically designed to be.

It should answer:
- What are the major components?
- What responsibilities do they own?
- What are the data boundaries?
- What is the execution model?
- What are the major runtime states and workflow paths?

## 1.3 Script_Relations.md
**Focus:** Execution topology  
**Primary Metric:** Dependency graphs and call sequences

`Script_Relations.md` documents runtime relationships and dependency wiring.

It should answer:
- Which modules call which?
- Which services or runtimes connect?
- Which modules invoke model providers?
- Which modules require secrets?
- How does memory or state move through the system?
- Where are contract boundaries and failure propagation paths?

## 1.4 Engineering_Standards.md
**Focus:** Quality governance and assurance controls  
**Primary Metric:** Enforced quality gates and verification rules

`Engineering_Standards.md` defines how the system must be written, validated, tested, reviewed, and accepted.

It should answer:
- What coding and verification standards govern the repo?
- What lint/type/test/static-analysis gates are required?
- What is blocking in CI?
- What must be reviewed before merge or release?

---

# 2. Skill Workflow

## Phase 0 — Repository Targeting
Inputs:
- repository root path
- repository name
- optional project description
- optional user-supplied context

Outputs:
- confirmed working directory
- declared scope of the run

## Phase 1 — Discovery Task (Mandatory)
Run the initial discovery probe before drafting any document.

### Required outputs from discovery
- root inventory
- identified languages
- identified package/build manifests
- probable entry points
- probable service/process boundaries
- scripts and automation surfaces
- test surfaces
- config and secret surfaces
- database/storage surfaces
- likely external integrations
- likely model/provider usage

### Discovery evidence rule
The quartet must be based on repository evidence first, not guesses.

## Phase 2 — Quartet Drafting
Use the discovery evidence to draft:
- `ABD.md`
- `Architecture.md`
- `Script_Relations.md`
- `Engineering_Standards.md`

## Phase 3 — Reconciliation
Check the quartet for internal consistency:
- `ABD.md` structure must not conflict with `Architecture.md`
- `Architecture.md` boundaries must not conflict with `Script_Relations.md`
- `Engineering_Standards.md` must govern the repo as actually implemented
- terminology should be normalized across all four documents

## Phase 4 — Enforcement Layer
Generate `agent.md` containing repository instructions that require the quartet to be updated whenever a change affects:
- structure
- boundaries
- execution topology
- model usage
- secrets/config usage
- testing/assurance policy

## Phase 5 — Ongoing Maintenance
The quartet becomes living governance documentation and must be reviewed during:
- enhancements
- repairs
- migrations
- refactors
- boundary shifts
- build/test changes
- provider/model changes

---

# 3. Deliverables

Every successful run of this skill must produce:

## Required deliverables
- `ABD.md`
- `Architecture.md`
- `Script_Relations.md`
- `Engineering_Standards.md`
- `agent.md`
- optional discovery evidence artifact such as `discovery_report.json` or `discovery_notes.md`

## Deliverable quality requirements
Each document must be:
- application-specific
- concise
- technically accurate
- evidence-based
- diagnostically useful
- maintainable
- non-overlapping in scope

---

# 4. Document Boundaries

## ABD.md must not become:
- an architecture essay
- a runtime call graph
- a standards policy

## Architecture.md must not become:
- a repo tree dump
- a low-level import graph
- a lint/test configuration spec

## Script_Relations.md must not become:
- a physical file inventory
- a purely aspirational architecture document
- a standards checklist

## Engineering_Standards.md must not become:
- an architecture substitute
- a repo inventory
- a dependency graph

---

# 5. Agent Skill Narration

The following narration can be used by an agent when executing this standard:

> I am executing the Diagnostic Quartet Standard for this repository.
> 
> My first task is discovery. I will inspect the codebase to identify its physical structure, entry points, languages, scripts, boundaries, storage surfaces, integration seams, and likely runtime topology.
> 
> I will then produce a repository-specific diagnostic quartet:
> - `ABD.md` for the physical implementation
> - `Architecture.md` for the logical design
> - `Script_Relations.md` for execution topology
> - `Engineering_Standards.md` for quality governance
> 
> I will also produce `agent.md`, which governs ongoing maintenance of the quartet during future enhancements, refactors, and operational changes.
> 
> My outputs must be evidence-based, concise, internally consistent, and useful for both human engineers and future agents.

---

# 6. Initial Discovery Script Requirement

The skill must include and use a Python discovery probe before drafting any of the quartet files.

## Discovery script goals
The probe should:
- scan the repository root
- inventory directories and files
- identify common manifests and configs
- detect likely languages and frameworks
- identify likely entry points
- locate test directories/files
- detect CI/configuration surfaces
- identify secret/config files
- search for common provider/model keywords
- emit structured output

## Minimum script behavior
- accept a target root path
- avoid scanning obvious heavy directories like `node_modules`, `.git`, `dist`, `build`, `.venv`, `venv`, `target`
- produce JSON output suitable for later drafting
- fail safely if the root is invalid

---

# 7. Drafting Rules

## ABD.md drafting rules
- use root-down inventory
- describe only major directories/files unless asked for exhaustive detail
- identify entry points and orchestration surfaces
- highlight diagnostic hotspots

## Architecture.md drafting rules
- document logical components and intent
- use Mermaid when helpful
- define data boundaries and execution model
- separate architecture from standards

## Script_Relations.md drafting rules
- document runtime connections and call chains
- identify model dependencies and secret-consuming modules
- trace memory/state flow where relevant
- identify cross-language/process boundaries

## Engineering_Standards.md drafting rules
- document actual or target standards clearly
- distinguish current-state vs target-state if the repo is immature
- define quality gates, review criteria, and CI blocking failures

---

# 8. Legacy Repository Mode

For pre-existing repositories with weak structure or no governance:

## Required behavior
- distinguish observed reality from recommended future state
- do not fabricate standards that do not exist; label them as proposed if absent
- identify structural debt explicitly
- capture undocumented boundaries as best-effort findings
- prefer evidence-backed statements over inference

## Recommended additional outputs
- “Known Gaps” section in each document
- “Proposed Governance Baseline” section in `Engineering_Standards.md`
- “Discovery Confidence” notes where evidence is limited

---

# 9. New Repository Mode

For new or greenfield repositories:

## Required behavior
- establish the quartet as soon as the basic application structure exists
- use the quartet to prevent uncontrolled drift
- require `agent.md` enforcement from the start

---

# 10. Maintenance Triggers

The quartet must be reviewed and updated when any of the following occur:

## ABD.md triggers
- directory/file changes
- entry point changes
- new subsystems
- major module movement

## Architecture.md triggers
- component boundary changes
- data-flow changes
- execution model changes
- storage or integration boundary changes

## Script_Relations.md triggers
- runtime call-path changes
- new services or processes
- API/IPC boundary changes
- model/provider changes
- secret usage changes
- memory-flow changes

## Engineering_Standards.md triggers
- lint/type/test/static-analysis changes
- CI gate changes
- review policy changes
- release acceptance changes
- tooling/pipeline changes

---

# 11. Required Agent Enforcement File

Each repository must receive an `agent.md` that instructs future contributors and agents to:
- read the quartet before major changes
- treat the quartet as living documentation
- update affected documents as part of the same change
- reject work that changes system reality without corresponding documentation maintenance

---

# 12. Acceptance Criteria

A run of this skill is complete only if:
- discovery was executed first
- all four documents were produced
- `agent.md` was produced
- document scopes are cleanly separated
- cross-document terminology is consistent
- outputs are application-specific
- outputs are suitable for ongoing maintenance

---

# 13. Recommended Repository Layout

```text
/docs/
  ABD.md
  Architecture.md
  Script_Relations.md
  Engineering_Standards.md
  agent.md
/tools/
  discovery_probe.py
```

This layout is recommended, not mandatory.

---

# 14. One-Line Definition

**Diagnostic Quartet Standard is a reusable agent skill for discovering a repository, producing four application-specific diagnostic/governance documents, and enforcing their maintenance over the life of the system.**
