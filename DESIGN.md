# Phase 0 architecture decisions

Proposals for review before implementation. Keep research and teaching on the same versioned records.

## ADR 001 · Local modular application

Use apps/web (React, TypeScript, Vite, Three.js), services/api (FastAPI, Pydantic, SQLAlchemy), migrations (Alembic), packages/contracts (OpenAPI), data/fixtures and tests. One PostgreSQL catalog permits transactional imports and relational checks. Separate services or a graph database would add operational cost before benchmarks justify them. Defer pgvector until a retrieval benchmark exists. Keep exact identifiers authoritative. Large matrices stay in native storage with versioned manifests.

Use a dedicated local development database and disposable test database. Refuse destructive tests against other targets. Prefer local containers if available, otherwise a separate native PostgreSQL instance. No cloud dependency.

## ADR 002 · Minimum migration

- catalog.source → source_release → artifact. Keep license, access class, version, locator and checksum. Unknown rights block redistribution. Use a synthetic local fixture first.
- bio.entity → entity_identifier. Stable UUID plus scoped namespace, accession, release and mapping status. Preserve source values and units. Never merge by name. bio.context captures taxon, tissue, assay and sample scope.
- evidence.assertion → assertion_version ↔ evidence.record through support rows with supporting, challenging or inconclusive roles. Keep exact source locator, independence group, limitations and review state. Separate evidence strength, replication, mechanism, applicability, contradiction and numerical uncertainty. No composite score.
- evidence.question links stable question IDs to entities, claim versions, gap type, search scope, alternatives and resolution criteria. Distinguish unsearched, missing measurement, disagreement and absent model linkage. Missing values require reasons.
- evidence.dependency connects versions. On correction flag downstream records with cycle-safe traversal. Preserve prior snapshots and show warnings. Record publication, discovery when documented, ingestion and revision dates separately for a future history view. Keep these distinct from playback, solver time and age biomarkers.
- ops.ingest_run tracks adapter version, manifest, errors and a unique source/release/record/version key. Quarantine invalid units and unresolved mappings. Publish atomically.

## ADR 003 · First interface and review

Read-only /api/v1 routes for health, sources, entities, assertions and questions. Exact IDs, bounded search, typed errors and cursor pagination. Bind scene nodes to entity IDs via a rights-reviewed manifest. Use an original schematic until a licensed asset passes review. Show the same evidence via accessible text navigation. Keep beginner wording and advanced details linked.

Test duplicate imports, failed transaction rollback, old-version replay, restricted export denial, correction propagation and no conversion of missing observations to zero. No private records or untrusted model execution.

## ADR 004 · Research agents

Start with public metadata and human-reviewed proposals. Evaluate optional local models on citation accuracy, unsupported claims and abstention against reviewer-labeled examples. Compare with a simple lookup baseline. Record model revision, settings and errors. Never grant catalog writes or treat generated answers as independent evidence. Future model runners require isolation, resource limits, explicit input contracts and held-out validation.
