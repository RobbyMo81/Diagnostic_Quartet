# ABD.md

## Goal
Define the physical implementation of the system as it actually exists in the repository so engineers and agents can diagnose issues, trace fault paths, and understand the current codebase quickly.

## Purpose
`ABD.md` is the as-built diagnostic reference for the project. It documents the repository as implemented, not as intended. Its purpose is to provide a concise, maintainable inventory of the codebase that supports troubleshooting, onboarding, refactoring, and agent reasoning.

This document is distinct from:
- `Architecture.md`, which defines the logical system design and data boundaries
- `Script_Relations.md`, which maps runtime dependencies and execution topology
- `Engineering_Standards.md`, which governs quality controls and assurance requirements

`ABD.md` answers a different question:

**What physically exists in the codebase, and what does each major part do?**

---

# 1. Scope

`ABD.md` documents:
- repository structure
- major directories
- major files
- entry points
- bootstrap and orchestration layers
- high-value diagnostic locations
- structural coupling relevant to troubleshooting

`ABD.md` does not document:
- intended architecture
- runtime call sequences in detail
- coding standards or QA controls
- product requirements

---

# 2. Governing Principles

## 2.1 As-Built, Not As-Designed
This document must reflect the implementation currently present in the repository.

## 2.2 Diagnostic Utility
Descriptions should be concise, specific, and useful for tracing faults or locating responsibility.

## 2.3 Structural Accuracy
When directories, files, entry points, or module boundaries change, `ABD.md` must be updated to match.

## 2.4 Signal Over Volume
The document should emphasize meaningful structure and critical implementation context rather than exhaustively describing trivial files.

---

# 3. Required Maintenance Rules

## 3.1 Initialization
`ABD.md` should be created immediately after the core repository structure is established.

## 3.2 Update Triggers
Update `ABD.md` when any of the following occur:
- new major directories are added
- key files are renamed or removed
- entry points change
- bootstrap paths change
- orchestration logic moves
- major subsystem boundaries shift
- repository structure materially changes

## 3.3 Source-of-Truth Relationship
`ABD.md` must be maintained in alignment with:
- `Architecture.md`
- `Script_Relations.md`
- `Engineering_Standards.md`

Together, these documents form the project’s diagnostic and governance reference set.

---

# 4. Required Content

## 4.1 Root-Level Inventory
Document the repository from the root downward, focusing on implementation-significant paths.

## 4.2 Directory Purpose
Each major directory should include a brief statement of purpose.

## 4.3 Major File Purpose
Each major file should include a concise functional description.

## 4.4 Entry Points
Identify:
- primary application entry points
- bootstrap files
- runtime coordinators
- background workers
- CLI entry points
- initialization surfaces

## 4.5 Diagnostic Relevance
Where useful, identify:
- error-prone modules
- boundary modules
- critical orchestration points
- persistence layers
- configuration surfaces
- external integration seams

---

# 5. Implementation Analysis

`ABD.md` serves as the project’s **physical implementation map**.

## 5.1 Hierarchical Inventory
The repository should be documented in a root-to-file hierarchy:

- Root
  - Directory
    - File
  - Directory
    - File

## 5.2 Entry Point Definition
The document should identify where execution begins and which modules coordinate startup or orchestration.

## 5.3 Fault Path Context
Where practical, note where failures commonly propagate:
- entry point to orchestrator
- orchestrator to worker
- service boundary to adapter
- persistence layer to consumer
- integration client to upstream caller

## 5.4 Component Purpose
Every major implementation unit should have a short, high-signal purpose statement.

---

# 6. Recommended Section Structure

A practical `ABD.md` should contain:

- Repository Overview
- Root Directory Map
- Major Directories and Purpose
- Major Files and Purpose
- Entry Points
- Bootstrap and Initialization Path
- Critical Diagnostic Surfaces
- Known Structural Couplings
- Update Notes

---

# 7. The Diagnostic Quartet Comparison

| Document | Focus | Primary Metric |
| --- | --- | --- |
| **`ABD.md`** | **Physical Implementation** | File/Folder Inventory & Purpose |
| **`Architecture.md`** | **Logical System Design** | Component Boundaries & Data Flow |
| **`Script_Relations.md`** | **Execution Topology** | Dependency Graphs & Call Sequences |
| **`Engineering_Standards.md`** | **Quality Governance & Assurance Controls** | Enforced Quality Gates & Verification Rules |

---

# 8. One-Line Definition

**`ABD.md` is the as-built diagnostic record of the repository, documenting the physical implementation so humans and agents can locate structure, responsibility, and fault paths quickly.**