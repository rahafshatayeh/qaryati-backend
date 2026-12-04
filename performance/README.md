# Qaryati Performance & Load Testing

This folder contains performance tests using k6.

## 1. Read-Heavy Scenario

File: read-heavy.js

Tests:

- GET /api/v1/villages
- Gradually increases virtual users.
- Measures response time and throughput.
- Checks the error rate.

## 2. Write-Oriented Scenario

File: write-oriented.js

Tests:

- POST /api/v1/villages
- PUT /api/v1/villages/:id
- DELETE /api/v1/villages/:id (test data cleanup)

Uses Admin authentication.

Each iteration creates a test village, updates it,
and deletes it after the test.

## 3. Metrics

The tests measure:

- Average Response Time
- P95 Latency
- Throughput (requests per second)
- Error Rate
- Create Duration
- Update Duration

## 4. Prerequisites

- Node.js dependencies installed.
- Database configured and migrated.
- Backend server running.
- k6 installed.
- Admin access for write testing.

## 5. Running the Tests

Read-heavy:

k6 run performance/read-heavy.js

Write-oriented:

k6 run performance/write-oriented.js

For write testing, provide an Admin JWT token
through the ADMIN_TOKEN environment variable.

## 6. Results Analysis

Review the k6 summary after each execution.

Compare:

- Average response time.
- P95 latency.
- Requests per second.
- Failed requests.
- Create and update durations.

Identify performance bottlenecks and document
evidence-based improvements.
