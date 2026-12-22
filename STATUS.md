# Project status · 20 December 2026

Phase 1 local preview in review. See [setup](docs/LOCAL.md) and [design](docs/architecture/0005-preview.md). No scientific records, models or running software have been validated. Independent scientific reviewers are needed.

## Priorities

- **P2-MCP** [Read-only MCP server](mcp-server/README.md) — Local stdio tools for Self and other clients using the public repository snapshot. Independent review pending.

- **P2-L** [Study digests](docs/STUDIES.md) — Two ten-paper batches on chemical and partial reprogramming. Abstract-level drafts require independent review.

- **P2-R** [Research platform](docs/WORKSPACE.md) — Local PostgreSQL accounts, catalog lookup, DOI registry and project evidence assessments. Scientific review pending.
- **P2-A** [Research assistant](docs/WORKSPACE.md#ask-a-model) — Optional Ollama or reusable in-memory Anthropic and OpenRouter keys. Cloud routing tested with mock responses only.
- **P2-W** [Local research workspace](docs/WORKSPACE.md) — Guest drafts, history, branches and source links.

- **P1-CHR** [Chromatin accessibility](docs/ACCESSIBILITY.md) — Local hg19 DNase and histone tracks. Transcript selection and interpretation await review.

- **P1-H** [Histones and TET enzymes](docs/HISTONES.md) — Six marks across three H3 lysines and three TET gene views. Scientific review pending.

- **P1-E** [Epigenetics and RNA](docs/EPIGENETICS.md) — Four teaching modules connected to reference excerpts and local clock annotations. Content review pending.

- **P1-G** [Cell functions and genome](docs/GENOME.md) — Local teaching preview with reference excerpts, an illustrative nucleus and exact clock annotations. Independent content review pending.

- **P1-C** [Biological Clock Explorer](docs/CLOCKS.md) — Local metadata adapter, filters and comparison in review. Scientific validation and redistribution review remain open.

Work is listed in priority order within each phase. [Task records](tasks.json) include estimates, dependencies and suggested roles. All tasks are unassigned. Estimates are planning ranges.

- **P0-1** Audit one public fibroblast dataset — Record rights, age coverage, donor counts, assay and blockers.
- **P0-2** Review the first question — Define eligible comparisons and independent replication criteria.
- **P0-3** Review the explorer path — Sketch keyboard and visual paths from skin to evidence with unknown states.
- **P1-1** Bootstrap isolated local development — Clean setup, empty migration, restore and health tests pass.
- **P1-2** Import one synthetic record twice — Stable IDs, rejection, rollback and revision history verified.
- **P1-3** Serve typed read-only records — Search, exact IDs, evidence, gaps and access checks pass.
- **P1-4** Connect schematic to evidence — Picking and keyboard selection return the same cited record.
- **P1-5** Reproduce from clean checkout — Independent run, CI, backup restore and correction replay documented.

## First demonstration

Select a schematic cell by mouse or keyboard, inspect a visibly synthetic observation and its source, find an unresolved question, then follow a correction to its earlier version. A second import must leave counts unchanged. A second developer must be able to reproduce the result locally.

## Later milestones

After the foundation, expand navigation and independent scenarios. Then reproduce one reviewed fibroblast comparison. Gate public application hosting on privacy, recovery and cost review. Add modalities and benchmark replaceable computational models only within verified domains. Public repository access is separate from software deployment.

## Founding decisions still open

Confirm reviewer roles, source eligibility, anatomical asset rights and scientific comparison criteria. The [first candidate](docs/science/IHP-Q001.md) remains under review. No paid services or proprietary data required for the first demo.
