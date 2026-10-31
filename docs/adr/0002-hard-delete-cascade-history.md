# ADR 0002: Hard delete with cascade, audit kept in history

- Status: Accepted
- Date: 2026-10-24
- Scope: Villages, Village Names

## Context

Deleting a village must also remove its names. We needed to decide between soft delete (a deleted flag) and hard delete.

## Decision

- **Hard delete.** Deleting a village removes the row.
- `village_names.village_id` uses `onDelete: 'cascade'`, so names are removed with the village.
- SQLite does not enforce foreign keys by default, so the connection runs `PRAGMA foreign_keys = ON` (`sqlite.pragma('foreign_keys = ON')` in `db/index.js`).
- The audit trail is not lost: history tables (ADR 0001) have no FK to villages and keep a record of the deletion.
- Cascade behavior is covered by integration tests.

## Alternatives considered

- Soft delete (`deleted_at` / `is_deleted`): allows recovery, but every query, index and unique rule must remember to filter deleted rows, and removed data stays in the database. Rejected to keep queries and code simple.

## Consequences

- (+) Simple queries, no hidden "deleted" rows, no filters to forget.
- (+) History still answers "who deleted what and when".
- (-) A deleted village cannot be restored from the main tables; it would have to be re-created from the history record.
- (-) Correctness depends on the foreign-keys pragma being on; it is set at connection time and tested.
