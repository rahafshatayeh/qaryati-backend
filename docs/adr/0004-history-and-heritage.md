# ADR 0004: History and Heritage module reuses the change-request workflow

- Status: Accepted
- Date: 2026-10-30
- Scope: Village history overview, historical events, heritage sites (landmarks), cultural items

## Context

Part 3 adds four kinds of content to a village: a history overview, dated historical events, heritage sites and cultural items. Each record must carry its source (provenance). Users can only propose changes, and an Admin decides, exactly as for villages (see ADR 0001).

## Decision

- Reuse the change-request workflow from ADR 0001 for all four entities. Each entity gets its own pending table and its own history table (8 new tables), plus the 4 content tables.
- Approve or reject runs in one transaction: apply the change, write the history row, delete the pending row. Direct Admin changes are logged as "Direct admin change".
- Public reads, Admin-only direct writes, any logged-in user can submit a request.
- "Landmarks" and "heritage sites" are the same entity. We use the name `heritage_sites`, with a `type` (archaeological_site, traditional_building, spring, religious_site, viewpoint, other).
- A village has **one** history overview (unique `village_id`). Saving it creates it the first time (201) and replaces it later (200).
- Every record has an optional `source` field. Verification means Admin approval: approved content is verified, there is no separate "verified" flag.
- Conflict strategy: never silently overwrite or duplicate. Duplicates return **409** and are checked again at approval time, because the data may have changed since the request was submitted.
  - heritage site: same name (ignoring case) in the village
  - historical event: same title and year in the village
  - cultural item: same name and category in the village
  - village history: only one per village
- Native SQL is used for the read-only report `GET /villages/:villageId/heritage-summary` (counts over four tables with `GROUP BY`). It goes through Drizzle's `sql` tag, so values are bound parameters. A planned `GET /village-stats` report was dropped and is not implemented. Everything else uses the Drizzle query builder.
- Content tables use hard delete with `ON DELETE CASCADE` from `villages` (see ADR 0002). History tables have no foreign key to `villages`.

## Alternatives considered

- Direct editing by users with an "unverified" flag: simpler, but unverified data would be public.
- A single generic content table with a `kind` column: fewer tables, but loses typed columns and indexes per entity.
- Soft delete for content: rejected, it adds a filter to every query (see ADR 0002).

## Consequences

- (+) Same behavior and same code shape as Part 1, so the team only learns one workflow.
- (+) Provenance and review history are kept for every change.
- (+) Indexes on `(village_id, event_year)`, `(village_id, type)` and `(village_id, category)` keep list queries fast.
- (-) 12 new tables and similar code repeated across the four entities (validation, service, repository and request files).
