# ADR 0008: In-memory read-through cache for village, geography and population reads

- Status: Accepted
- Date: 2026-12-02
- Scope: Villages list/search, Geography reads, Population reads

## Context

Load testing with 10,000 villages showed that the village list and search were the bottleneck: `p(95)` was 104 ms at only 20 virtual users (see `docs/performance.md`). The search uses `LIKE '%term%'`, which cannot use a B-tree index, and every request also runs a second `COUNT(*)` query. The data changes rarely compared with how often it is read.

## Decision

- Add one small in-memory TTL cache (`utils/cache.js`) used by the service layer, never by controllers or repositories.
- **Cached:** village list/search (rows and total together, one key built from every query parameter), geography reads (location, neighbors, nearby search) and population reads (history, latest).
- **Not cached:** village details by id, authenticated write operations, and "not found" results (only non-null values are stored, so a missing item is never remembered).
- **Invalidation:** every create, update or delete clears the related key prefix (`villages:`, `location:<id>:`, `nearby:`, `neighbors:<id>:`, `population:<id>:`).
- **Safety net:** entries expire after `CACHE_TTL_SECONDS` (default 60) and the cache holds at most `CACHE_MAX_ENTRIES` entries (default 1000), evicting the oldest first.
- **Configuration:** `CACHE_ENABLED`, `CACHE_TTL_SECONDS`, `CACHE_MAX_ENTRIES`. The cache is off by default in tests so each test sees fresh data.

## Alternatives considered

- **Add or change a database index:** a leading-wildcard `LIKE` cannot use a normal index, so it would not fix the search.
- **SQLite FTS5 full-text search:** would make the first, uncached search fast too, but it needs a schema change, sync triggers and a different matching behavior. Kept as a future step.
- **Redis or another shared cache:** works across several server instances, but adds a new service to run and operate. Too heavy for the current single-instance deployment.
- **No cache:** simplest, but the measured latency was too high for the read-heavy use case.

## Consequences

- (+) Measured result: read `p(95)` 104.41 ms to 10.38 ms, average 35.01 ms to 3.28 ms, 0% errors.
- (+) No schema change, no new infrastructure, and easy to switch off with one variable.
- (-) The cache lives in one process. With several instances each has its own cache and invalidation does not reach the others.
- (-) Data can be up to `CACHE_TTL_SECONDS` stale if a change bypasses the invalidation hooks.
- (-) Clearing all `villages:` keys on every village write is coarse. Many writes would keep the list cache empty.
