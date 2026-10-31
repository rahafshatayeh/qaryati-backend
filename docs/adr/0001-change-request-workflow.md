# ADR 0001: Change-request workflow with pending and history tables

- Status: Accepted
- Date: 2026-10-24
- Scope: Villages, Village Names

## Context

The platform has two roles: Admin and User. Users must not modify village data directly. They propose changes (create, update, delete) and an Admin decides. Every decision must be traceable after the fact, including for villages that are later deleted.

## Decision

- One pending table and one history table **per entity**, not one generic table:
  `village_requests`, `village_request_history`, `village_name_requests`, `village_name_request_history`.
- A pending table only holds requests awaiting a decision.
- Approve or reject runs in **one database transaction**: apply the change (approve only), write a history row, delete the pending row. Either all three happen or none.
- Direct Admin changes (no request) are also written to history with the note "Direct admin change", in the same kind of transaction.
- History tables have **no foreign key** to `villages`, so history survives village deletion.

## Alternatives considered

- One generic `requests` table with a JSON payload: fewer tables, but no typed columns, no validation by schema, harder to query and to index.
- Keeping decided requests in the same table with a status column: the pending list gets polluted and every query needs a status filter.

## Consequences

- (+) Pending queries are small and fast; history is an append-only audit log.
- (+) The transaction prevents half-applied changes.
- (-) More tables and some duplicated columns between pending and history.
- (-) Adding a new entity that needs approval means adding two more tables.
