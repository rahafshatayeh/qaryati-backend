# ADR 0005: External geocoding behind a provider abstraction, with timeout, retry and pacing

- Status: Accepted
- Date: 2026-12-02
- Scope: External API integration (`GET /api/v1/geocode`)

## Context

The project must integrate with an external API (geocoding) and survive its failures: timeouts, errors, rate limits. The public Nominatim service is free but asks clients to make at most one request per second, and it can be slow or unavailable.

## Decision

- **Abstraction:** `services/geocoding/geocodingService.js` depends only on a provider object with a `geocode(query, { signal })` method. `nominatimProvider.js` is the only file that knows Nominatim. Replacing the provider means writing one new file and changing `services/geocoding/index.js`.
- **Timeout:** each provider call is aborted after 5 s (`GEOCODER_TIMEOUT_MS`) and returns `504 GEOCODING_TIMEOUT`.
- **Retry:** up to 2 retries (`GEOCODER_MAX_RETRIES`) with exponential backoff (500 ms, then 1 s), only for errors marked retryable. Validation errors, "not found" and "busy" are never retried because repeating them cannot succeed.
- **Pacing:** at most one provider call per second (Nominatim policy). If the wait would exceed 5 s the request fails fast with `503 GEOCODING_BUSY` instead of piling up.
- **Cache:** 24 hours, at most 500 entries, in memory. "Not found" is cached too, so repeated bad queries do not reach the provider.
- **De-duplication:** identical concurrent queries share one provider call.
- **Endpoint protection:** 10 requests per minute per client IP, and a valid token is required.
- **Failure behavior:** provider failures become structured API errors (`GeocodingError`, which extends `AppError`) and never crash the server.
- **Data policy:** geocoding output is a suggestion only. Coordinates are stored through the normal request workflow with a `coordinatesSource`.

## Alternatives considered

- **Call the provider directly from the controller:** shorter, but tightly coupled to one provider and hard to test.
- **No retry:** simpler, but one network glitch would fail a request that would have succeeded.
- **Retry on every error:** wastes the provider's rate budget on errors that cannot succeed.
- **Paid provider (Google, Mapbox):** more reliable and higher limits, but needs an API key, billing and secret management.

## Consequences

- (+) Failures are bounded in time and handled without crashing, and the provider can be replaced with limited impact.
- (+) Unit tests mock the provider, so no test calls the real service.
- (-) Pacing, cache and de-duplication live in process memory, so they do not coordinate across several instances.
- (-) The public Nominatim service has no availability guarantee, and a request may wait up to 5 s for its slot.
