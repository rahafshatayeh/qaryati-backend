# Qaryati API

Qaryati is a layered Node.js / Express backend for managing knowledge about Palestinian villages. It uses SQLite through Drizzle ORM, JWT authentication and an Admin/User approval workflow for data changes.

## Tech stack

- Node.js, Express 5
- SQLite (better-sqlite3) with Drizzle ORM and drizzle-kit migrations
- zod for request validation
- jsonwebtoken and bcryptjs for authentication
- express-rate-limit and cors for API protection
- Jest and Supertest for tests

## Architecture

Requests flow through four layers:

```
routes -> middlewares -> controllers -> services -> repositories -> database
```

| Folder          | Responsibility                                                               |
| --------------- | ---------------------------------------------------------------------------- |
| `config/`       | Central environment configuration (fails fast if `JWT_SECRET` is missing)    |
| `db/`           | Database connection (`index.js`) and Drizzle schema (`schema.js`)            |
| `routes/`       | Endpoint definitions under `/api/v1`                                         |
| `middlewares/`  | Auth, role check, body/query/params validation, rate limiting, error handler |
| `controllers/`  | Read the request, call a service, send the response                          |
| `services/`     | Business rules (permissions, request workflow, transactions)                 |
| `repositories/` | The only layer that talks to the database                                    |
| `utils/`        | zod schemas, `AppError`                                                      |
| `scripts/`      | Utility scripts (e.g. `seedAdmin.js`)                                        |
| `tests/`        | Integration tests and `tests/unit/` unit tests                               |
| `drizzle/`      | Generated SQL migrations                                                     |
| `docs/`         | Postman collection and ADRs                                                  |

## Getting started

```bash
npm install
cp .env.example .env      # then fill in the values
npm run db:generate       # only when schema.js changed
npm run db:migrate
npm run seed:admin        # creates the first Admin
npm run dev
```

### Environment variables

| Variable                                          | Required    | Description                                                                |
| ------------------------------------------------- | ----------- | -------------------------------------------------------------------------- |
| `JWT_SECRET`                                      | yes         | Secret used to sign tokens. The server refuses to start without it.        |
| `JWT_EXPIRES_IN`                                  | no          | Token lifetime, for example `24h`                                          |
| `PORT`                                            | no          | Server port                                                                |
| `DB_FILE`                                         | no          | SQLite file path (`:memory:` in tests)                                     |
| `BCRYPT_ROUNDS`                                   | no          | Password hashing cost, for example `10` (lowered in tests)                 |
| `CORS_ORIGIN`                                     | no          | Allowed origin(s). `*` allows any origin; set a real origin in production. |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | for seeding | Used by `npm run seed:admin` to create the first Admin                     |

`.env.example` lists every variable with placeholder values. Copy it to `.env` and change the values. Never commit `.env`, and never reuse a real password in `.env.example`.

### npm scripts

| Script                | Purpose                                             |
| --------------------- | --------------------------------------------------- |
| `npm start`           | Run the server (`node index.js`)                    |
| `npm run dev`         | Run with auto-reload (`nodemon index.js`)           |
| `npm test`            | Run all tests (`jest --runInBand`)                  |
| `npm run lint`        | Check code quality with ESLint                      |
| `npm run lint:fix`    | Fix fixable ESLint problems                         |
| `npm run format`      | Format all files with Prettier                      |
| `npm run db:generate` | Generate SQL migrations from `db/schema.js`         |
| `npm run db:migrate`  | Apply migrations to the SQLite file                 |
| `npm run db:studio`   | Open Drizzle Studio to browse the data              |
| `npm run seed:admin`  | Create the first Admin from the `ADMIN_*` variables |

### Workflow for database changes

1. Edit `db/schema.js`.
2. Run `npm run db:generate`.
3. Run `npm run db:migrate`.
4. Commit `db/schema.js` and the generated files in `./drizzle`.

---

# Authentication, Users and Villages (Part 1)

## Roles and permissions

Only two roles exist: **Admin** and **User**.

| Action                                             | Anonymous | User | Admin |
| -------------------------------------------------- | --------- | ---- | ----- |
| Register / login                                   | yes       | yes  | yes   |
| Read villages and names                            | yes       | yes  | yes   |
| Submit a change request (create / update / delete) | no        | yes  | yes   |
| Change villages and names directly                 | no        | no   | yes   |
| Approve or reject requests                         | no        | no   | yes   |
| Promote a user to Admin / create Admin             | no        | no   | yes   |

## Authentication

- `POST /auth/register` and `POST /auth/login` return a JWT.
- Send it as `Authorization: Bearer <token>` on protected routes.
- The token contains the user id and role and expires after 24 hours.
- Passwords are hashed with bcrypt and never returned by the API.
- Change password requires the current password. A wrong current password returns **400**.
- **Known trade-off:** the role is stored in the token, so a role change takes effect only after the token expires or the user logs in again (up to 24 hours). See ADR 0003.

## Data model

- `users`: accounts with a role (Admin or User).
- `villages`: village identity (Arabic and English name, governorate, municipality, name meaning and origin).
- `village_names`: alternative names of a village. Type is one of `alternative`, `transliteration`, `historical`.
- `village_requests` / `village_name_requests`: **pending** requests only.
- `village_request_history` / `village_name_request_history`: every decision (approved, rejected, or a direct admin change). They have **no foreign key** to villages or village names (only to users), so history survives deletion.

### Change-request workflow

1. A User submits a request (create, update or delete). It is stored in the pending table.
2. An Admin lists pending requests and approves or rejects one.
3. In **one transaction**: the change is applied (approve only), a history row is written, and the pending row is deleted.
4. Direct Admin changes skip the request but are still written to history ("Direct admin change").

Deleting a village is a **hard delete**; its names are removed by `ON DELETE CASCADE` (foreign keys are enabled with `PRAGMA foreign_keys = ON`). See ADR 0001 and ADR 0002.

## Village API features

The village list endpoint supports:

- **Search** by current name and by alternative names
- **Filter** (for example by governorate)
- **Sort** with an allow-listed sort field and direction
- **Pagination** with `page` and `limit`

Query, params and body are each validated by their own middleware (`validateQuery`, `validateParams`, `validateBody`).

The exact paths, parameters and example responses are in the Postman collection: `docs/qaryati.postman_collection.json`.

## Error model

All errors use one JSON shape, produced by `middlewares/errorHandler.js`:

```json
{
  "success": false,
  "timestamp": "2026-10-24T10:00:00.000Z",
  "status": 404,
  "code": "REQUEST_NOT_FOUND",
  "message": "Request not found",
  "path": "/api/v1/village-requests/99/approve",
  "errors": []
}
```

- Known errors are thrown as `new AppError(status, code, message, details)`.
- Validation failures return 400 and list the problems in `errors`.
- Unknown errors return 500 with the code `INTERNAL_ERROR` and a generic message; internals are never leaked.

| Status | Meaning                              |
| ------ | ------------------------------------ |
| 400    | Invalid input or malformed JSON      |
| 401    | Missing or invalid token             |
| 403    | Authenticated but not allowed (role) |
| 404    | Resource not found                   |
| 409    | Conflict (for example duplicate)     |
| 429    | Too many requests (rate limit)       |
| 500    | Unexpected server error              |

## Indexing

Indexes defined in `db/schema.js`:

| Index                          | Column                     | Why                                                 |
| ------------------------------ | -------------------------- | --------------------------------------------------- |
| `idx_villages_current_name`    | `villages.current_name`    | Search and sort by name                             |
| `idx_villages_governorate`     | `villages.governorate`     | Filter by governorate                               |
| `idx_village_names_village_id` | `village_names.village_id` | Fast lookup of a village's names and cascade delete |

## Security

- `JWT_SECRET` is required at startup.
- Rate limits: 300 requests / 15 min for the whole API, 20 requests / 15 min on register, login and change-password (HTTP 429 when exceeded).
- CORS is configured through `CORS_ORIGIN` (`*` in the example file; restrict it in production).
- Request input is validated with zod before reaching controllers.

## Testing

```bash
npm test
```

118 tests run against an in-memory SQLite database (`DB_FILE=:memory:`) with a reduced bcrypt cost. They include integration tests for auth, villages, village names and both request workflows, and unit tests for services with mocked repositories.

## Documentation

- API: `docs/qaryati.postman_collection.json` (import into Postman; variables `baseUrl` and `token`)
- Design decisions: `docs/adr/`



---

# Geography & Location (Feature 2)

Village geography is stored separately from the village identity record.

A village location can include latitude, longitude, coordinate source,
location summary, terrain, access description, elevation, and land area.

Direct location create, update, and delete operations are restricted
to Admin users.

## Geography endpoints

All paths are relative to:

`http://localhost:3000/api/v1`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/villages/location/nearby` | Find nearby villages | Public |
| GET | `/villages/:villageId/location` | Get village location | Public |
| GET | `/villages/:villageId/location/coordinates` | Get coordinates | Public |
| GET | `/villages/:villageId/location/summary` | Get location summary | Public |
| GET | `/villages/:villageId/location/terrain` | Get terrain | Public |
| GET | `/villages/:villageId/location/access` | Get access description | Public |
| GET | `/villages/:villageId/location/measurements` | Get measurements | Public |
| POST | `/villages/:villageId/location` | Create location | Admin |
| PUT | `/villages/:villageId/location` | Update location | Admin |
| DELETE | `/villages/:villageId/location` | Delete location | Admin |
| GET | `/villages/:villageId/neighboring-locations` | List neighboring places | Public |
| GET | `/villages/:villageId/neighboring-locations/:id` | Get neighboring place | Public |
| POST | `/villages/:villageId/neighboring-locations` | Create neighboring place | Admin |
| PUT | `/villages/:villageId/neighboring-locations/:id` | Update neighboring place | Admin |
| DELETE | `/villages/:villageId/neighboring-locations/:id` | Delete neighboring place | Admin |

## External Geocoding Integration

The project integrates with Nominatim (OpenStreetMap) to convert
a place name or address into geographic coordinates.

Endpoint:

`GET /api/v1/geocode?query=Nablus`

Authentication is required.

The endpoint is limited to 10 requests per minute per client IP.

The integration uses a provider abstraction:

- `services/geocoding/nominatimProvider.js`
- `services/geocoding/geocodingService.js`
- `services/geocoding/geocodingError.js`
- `services/geocoding/index.js`

The geocoding service provides:

- Request timeout handling.
- Retry handling for retryable upstream errors.
- Request pacing to respect provider limits.
- Caching of results.
- Deduplication of concurrent requests.
- Provider isolation to allow future provider replacement.

The external provider is not used as a source of permanent village
data without verification. Administrators should verify coordinates
and store them with an appropriate source.

## Geocoding environment variables

| Variable | Default | Description |
|---|---|---|
| `GEOCODER_USER_AGENT` | `qaryati-app/1.0 (student project)` | Identifies the application |
| `GEOCODER_COUNTRY_CODES` | `ps` | Country code filter |
| `GEOCODER_TIMEOUT_MS` | `5000` | Request timeout |
| `GEOCODER_MAX_RETRIES` | `2` | Number of retries |

## Feature 2 testing

Feature 2 includes:

- Village location unit tests.
- Neighboring location unit tests.
- Geography API integration tests.
- Geocoding service unit tests.
- Nominatim provider unit tests.
- Geocoding rate limiter integration tests.

Run all tests using:

`npm test`
