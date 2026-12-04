# Performance & Load Testing Report

This report describes how Qaryati was load tested with k6, the bottleneck we found, the optimization we applied, and the before/after result.

## 1. Summary

- Two scenarios were tested: a **read-heavy** scenario (village search, listing, details) and a **write-oriented** scenario (authenticated create, update, delete).
- The read scenario showed a clear limitation: with 10,000 villages, `p(95)` was **104.41 ms** at only 20 virtual users.
- The cause was the village list/search query, which scans the whole table on every request.
- We added an in-memory read-through cache for the village list/search with invalidation on writes.
- Result: read `p(95)` dropped from **104.41 ms to 10.38 ms (about 10x)**, average from **35.01 ms to 3.28 ms**, with **0% errors** before and after.
- The write scenario was measured once, on the current code, as a baseline. It has no "before" value.

## 2. Test environment and method

| Item          | Value                                                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Tool          | k6 (scripts in `performance/`)                                                                                                           |
| Application   | Node.js, Express 5, SQLite (better-sqlite3), Drizzle ORM                                                                                 |
| Data          | 10,000 villages, each with 1 alternative name and 3 population records (`node scripts/seedPerf.js 10000`)                                |
| Machine       | One local machine. The server and k6 ran on the same computer, so they compete for CPU                                                   |
| Rate limiting | Disabled with `RATE_LIMIT_DISABLED=true` for both runs, so the limiter does not distort the result. This must never be set in production |
| Raw results   | `results/read-before.json`, `results/read-after.json`, `results/write-before.json`                                                       |

Reproduce:

```bash
node scripts/seedPerf.js 10000
RATE_LIMIT_DISABLED=true npm start

# read-heavy (same settings before and after)
SLEEP=0.05 k6 run --summary-export=results/read-after.json performance/read-heavy.js

# write-oriented (needs an Admin token)
ADMIN_TOKEN=<token> k6 run --summary-export=results/write-before.json performance/write-oriented.js
```

### Scenario 1: read-heavy (`performance/read-heavy.js`)

- Load: 5, then 10, then 20 virtual users, 2m30s in total.
- Pause between iterations: `SLEEP=0.05` (50 ms).
- Request mix per iteration:
  - 50% `GET /villages?search=...&limit=50` (search)
  - 25% `GET /villages?governorate=...&page=N&limit=50` (list)
  - 25% `GET /villages/:id` (details)
- Thresholds: `p(95) < 2000 ms`, error rate under 1%, checks above 99%.

### Scenario 2: write-oriented (`performance/write-oriented.js`)

- Load: 3 virtual users for 30 seconds, with a 1 s pause per iteration.
- Each iteration: `POST /villages`, then `PUT /villages/:id`, then `DELETE /villages/:id` (cleanup), all as Admin.
- Each write also inserts an audit row in `village_request_history`.

## 3. Results

### 3.1 Read-heavy: before and after

| Metric                         |        Before |        After |                    Change |
| ------------------------------ | ------------: | -----------: | ------------------------: |
| Average response time          |      35.01 ms |      3.28 ms |     -90.6% (10.7x faster) |
| Median                         |      20.31 ms |      1.66 ms |                    -91.8% |
| p(90)                          |      85.46 ms |      5.48 ms |                    -93.6% |
| **p(95)**                      | **104.41 ms** | **10.38 ms** | **-90.1% (10.1x faster)** |
| Max                            |     314.72 ms |    191.25 ms |                      -39% |
| Throughput                     |    96.1 req/s |  149.2 req/s |                      +55% |
| Total requests                 |        14,418 |       22,385 |                      +55% |
| Error rate (`http_req_failed`) |            0% |           0% |                      none |
| Checks passed                  |          100% |         100% |                      none |

By endpoint:

| Endpoint                           | Avg before | Avg after | p(95) before | p(95) after |
| ---------------------------------- | ---------: | --------: | -----------: | ----------: |
| List (`governorate` filter, paged) |   33.30 ms |   3.34 ms |    103.87 ms |    11.17 ms |
| Search (`search` term)             |   39.33 ms |   3.28 ms |    107.75 ms |    10.23 ms |
| Details (`/villages/:id`)          |   27.91 ms |   3.23 ms |     97.31 ms |     9.50 ms |

How to read the throughput: the test is closed-loop. Each virtual user waits for a response and then sleeps 50 ms, so faster responses produce more iterations. Throughput here is a supporting number, not the maximum capacity of the server.

### 3.2 Write-oriented: baseline (current code, with the cache)

| Metric                               |                          Value |
| ------------------------------------ | -----------------------------: |
| Average response time (all requests) |                       23.19 ms |
| Median                               |                       17.16 ms |
| p(90)                                |                       45.85 ms |
| **p(95)**                            |                   **64.22 ms** |
| Max                                  |                      132.79 ms |
| Create (avg / p95)                   |            22.81 ms / 52.21 ms |
| Update (avg / p95)                   |            23.81 ms / 54.26 ms |
| Throughput                           | 8.37 req/s (2.79 iterations/s) |
| Error rate                           |  0% (252 of 252 checks passed) |

This is a baseline only. The load is light (3 virtual users, 1 s pause), so it shows latency under low load, not the write capacity of the system. Writes are about 7x slower than cached reads (23 ms against 3 ms) because each write runs a database transaction and also writes an audit row.

## 4. Bottleneck analysis

**Observed limitation.** Before the change, all three read endpoints had `p(95)` near 100 ms at only 20 users, and `max` above 300 ms.

**Root cause.** The village list/search is the expensive path:

- The search uses `LIKE '%term%'` on `current_name`, `english_name`, and on `village_names.name` through a subquery. A pattern that starts with `%` cannot use the B-tree indexes, so SQLite scans the table.
- Each request runs two queries with the same filter: one for the page of rows and one `COUNT(*)` for the total. That doubles the scanning work.
- The list request filters by `governorate` and pages through 50 rows at a time, then also pays for the count.
- `better-sqlite3` is synchronous, and Node.js runs on one thread. While a slow query runs, every other request waits. This explains why the details endpoint, a primary-key lookup, also got slower: it was queued behind scans from search and list.

The profiling helper `scripts/profileQueries.js` times these queries separately and prints the `EXPLAIN QUERY PLAN` for the search query.

**Why the cache was chosen.** The village data changes rarely compared with how often it is read, and the same list and search queries are repeated by many users. Caching removes the repeated scans completely, and needs no schema change.

## 5. Optimization applied

An in-memory read-through cache (`utils/cache.js`), used by `services/villageService.js`:

- **What is cached:** the result of the village list and search, rows and total together, under one key built from all parameters (`limit`, `offset`, `sortBy`, `order`, `search`, `governorate`, `municipality`).
- **What is not cached:** village details by id, "not found" results (only non-null values are stored), and anything for authenticated write operations.
- **Invalidation:** create, update and delete of a village clear every `villages:*` key, so a changed village does not appear stale.
- **Safety net:** each entry expires after `CACHE_TTL_SECONDS` (default 60 s). The cache is limited to `CACHE_MAX_ENTRIES` entries (default 1000) and evicts the oldest one first.
- **Configuration:** `CACHE_ENABLED`, `CACHE_TTL_SECONDS`, `CACHE_MAX_ENTRIES`. The cache is off by default when `NODE_ENV=test` so each test sees fresh data.

## 6. Limitations and honest notes

1. **One run per scenario.** Each number comes from a single run. Averages of several runs would be stronger evidence.
2. **The test workload is cache-friendly.** The scripts use only 8 search terms and 4 governorates over 20 pages, so the cache hit rate becomes very high after the first requests. With a wider variety of real queries the improvement would be smaller than 10x.
3. **The details endpoint is not cached, but it also improved (97.31 ms to 9.50 ms).** The optimization cannot be the direct cause. The most likely explanation is the head-of-line blocking described in section 4: removing the slow scans freed the event loop for the id lookups. We did not prove this with a separate measurement.
4. **Same machine for server and k6,** and the second run happened after the first, so background load on the computer may differ slightly between runs.
5. **The cache is per process.** With several server instances each one would have its own cache and invalidation would not reach the others. A shared cache such as Redis would be needed to scale out.
6. **Write path.** No optimization was applied to writes, and no "before" value exists for them. Invalidation adds almost no cost, but a large number of writes would keep emptying the list cache.
7. **`max` latency** after the change (191 ms) is most likely the first requests with an empty cache, and should not be used for comparison.

## 7. Possible next steps (not applied)

- Replace `LIKE '%term%'` with SQLite FTS5 (full-text search) to make the first, uncached search fast too.
- Avoid the second `COUNT(*)` query, or cache the total separately with a longer TTL.
- Cache village details by id, with invalidation on update and delete.
- Repeat each scenario 3 times and report the average, and run a higher write load to find the real write limit.
