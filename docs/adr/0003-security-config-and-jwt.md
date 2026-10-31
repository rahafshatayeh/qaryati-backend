# ADR 0003: Security configuration, rate limiting and JWT role staleness

- Status: Accepted
- Date: 2026-10-24
- Scope: Authentication, API-wide middleware

## Context

The API needs authentication, protection against brute force and abuse, and safe configuration handling.

## Decision

- **Central config** in `config/index.js`. The app **fails fast at startup** if `JWT_SECRET` is missing, instead of running with an insecure default.
- **Passwords** are hashed with bcryptjs. The cost factor comes from `BCRYPT_ROUNDS` (lowered only in tests).
- **Rate limiting** with express-rate-limit:
  - `apiLimiter`: 300 requests per 15 minutes on the whole API.
  - `authLimiter`: 20 requests per 15 minutes on register, login and change-password.
  - Exceeding a limit returns HTTP 429.
- **CORS** is enabled via the `cors` package; the allowed origin comes from `CORS_ORIGIN` (`*` in the example file, to be restricted in production).
- **Helmet is not used.** This is a JSON API without HTML responses, so most Helmet headers add little value for this project.
- **JWT** carries the user id and role and expires after 24 hours.
- **Wrong current password** on change-password returns 400 (validation-style error), not 401, to avoid confusing it with an invalid or expired token.

## Known trade-off: stale role in the JWT

The role is stored inside the token. If an Admin promotes or demotes a user, the old token keeps the old role **for up to 24 hours** until it expires or the user logs in again.

Why we accepted it: it keeps every request stateless and avoids a database lookup on each call.
Mitigations if needed later: shorter expiry, or re-read the role from the database in the auth middleware.

## Alternatives considered

- Load the user from the database on every request: always-fresh role, but one extra query per request.
- Refresh tokens and revocation list: more secure, but out of scope for this project.

## Consequences

- (+) Fast stateless auth; startup refuses unsafe configuration; brute force on auth routes is limited.
- (-) Role changes are not instant.
- (-) Rate limits are per process memory, so they reset on restart and are not shared across multiple instances.
