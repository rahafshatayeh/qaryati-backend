# ADR 0007: Native SQL for the nearby-villages search

- Status: Accepted
- Date: 2026-12-02
- Scope: `GET /api/v1/villages/location/nearby` (`villageLocationRepository.findNearbyVillageLocations`)

## Context

The specification requires an ORM, and also native or raw SQL in selected data-access cases. Finding villages within a radius needs a distance calculation (haversine) and sorting by distance, which the query builder of the ORM does not express well.

## Decision

- Use the ORM (Drizzle) for ordinary CRUD, and the `sql` template for this one query.
- The query has two steps. First a **bounding box** on latitude and longitude limits the candidate rows, so the existing coordinates index can be used (`idx_village_locations_coords`). Then the **haversine distance** is computed only for those rows and filtered by `distanceKm <= radius`, sorted ascending, with `LIMIT` and `OFFSET`.
- All values go through the `sql` template as bound parameters, never by string concatenation, so the query is not open to SQL injection.
- The query stays inside the repository layer. Services and controllers do not know it is raw SQL.
- Results are cached for a short time (ADR 0004) and the cache is cleared when a location changes.

## Alternatives considered

- **Load all locations and compute distance in JavaScript:** simple, but reads every row on every request.
- **SpatiaLite or R-Tree extension:** a proper spatial index, but adds an extension to install and deploy. Too heavy for this scale.
- **Bounding box only:** fast, but returns a square, not a circle, so distances would be wrong at the corners.

## Consequences

- (+) The database does the filtering and sorting, and only the needed rows reach Node.js.
- (+) Satisfies the requirement to show native SQL in a justified case.
- (-) The SQL is tied to SQLite's math functions, so moving to another database needs a review of this query.
- (-) The bounding box uses an approximation (111.32 km per degree of latitude), which is accurate enough for village-scale radii.
