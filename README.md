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

Qaryati follows a layered backend architecture. An incoming HTTP request is
matched by a route, passes through the required middleware, reaches a controller,
and then moves through the service and repository layers before database access.
The response returns through the controller to the client.

```mermaid
flowchart TD
    Client[Client / Postman] --> Routes[Express Routes]
    Routes --> Middleware[Middleware]
    Middleware --> Controllers[Controllers]
    Controllers --> Services[Services]
    Services --> Repositories[Repositories]
    Repositories --> ORM[Drizzle ORM]
    ORM --> DB[(SQLite Database)]
    Middleware --> Auth[JWT Authentication and Role Authorization]
    Middleware --> Validation[Zod Validation]
    Services --> Geo[Geocoding Service]
    Geo --> Provider[Nominatim Provider]
```

| Layer / Folder         | Responsibility                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `app.js` and `routes/` | Configure the Express application and define API endpoints under `/api/v1`.                                                        |
| `middlewares/`         | Handle authentication, role authorization, body/query/parameter validation, rate limiting, request logging and centralized errors. |
| `controllers/`         | Read the HTTP request, call the appropriate service and return the HTTP response.                                                  |
| `services/`            | Implement business rules, permissions, request approval workflows, consistency checks and transactions.                            |
| `repositories/`        | Encapsulate database reads and writes used by services.                                                                            |
| `db/`                  | Configure the SQLite connection and define database tables and relationships through Drizzle schemas.                              |
| `config/`              | Load and validate environment-based application configuration.                                                                     |
| `utils/`               | Provide shared validation schemas, application errors and helper utilities.                                                        |
| `scripts/`             | Provide operational scripts such as `seedAdmin.js`.                                                                                |
| `tests/`               | Contain API integration tests and service unit tests under `tests/unit/`.                                                          |
| `drizzle/`             | Store generated SQL migration files and migration metadata.                                                                        |
| `docs/`                | Store the Postman collection, performance documentation and Architecture Decision Records (ADRs).                                  |
| `performance/`         | Store k6 read-heavy and write-oriented performance scenarios.                                                                      |

### Technology choices and rationale

| Technology                  | Role in the project            | Rationale                                                                                                            |
| --------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Node.js                     | JavaScript runtime             | Allows the backend to use JavaScript and its asynchronous I/O model.                                                 |
| Express 5                   | HTTP framework                 | Provides routing and middleware composition for the REST API.                                                        |
| SQLite                      | Relational database            | Provides a lightweight relational database that is straightforward to run locally and in automated tests.            |
| better-sqlite3              | SQLite driver                  | Provides the SQLite connection used by the application and Drizzle.                                                  |
| Drizzle ORM and drizzle-kit | Database access and migrations | Keep table definitions in code, support structured database queries and generate SQL migrations from schema changes. |
| Zod                         | Input validation               | Validates request bodies, query parameters and route parameters before business logic runs.                          |
| jsonwebtoken                | Authentication tokens          | Signs and verifies JWTs used to identify authenticated users and their roles.                                        |
| bcryptjs                    | Password security              | Hashes passwords before they are stored.                                                                             |
| express-rate-limit          | Request rate limiting          | Limits repeated requests to reduce abuse of API endpoints.                                                           |
| cors                        | Cross-origin configuration     | Controls which browser origins may access the API.                                                                   |
| Jest                        | Automated testing              | Runs unit and integration test suites.                                                                               |
| Supertest                   | HTTP integration testing       | Sends HTTP requests to the Express application during API tests.                                                     |
| k6                          | Performance testing            | Exercises read-heavy and write-oriented API scenarios and reports latency, throughput and error rates.               |
| Nominatim (OpenStreetMap)   | External geocoding provider    | Converts place-name queries into geographic coordinates through the project's provider abstraction.                  |

### Database ERD

The following high-level ERD shows the main domain entities and their key
relationships. Request and request-history tables are maintained per feature;
they are omitted from this overview to keep the diagram readable. The Drizzle
schema files in `db/` remain the source of truth for exact columns, constraints
and foreign-key definitions.

```mermaid
erDiagram
    USERS {
        int id PK
        string username
        string email
        string password_hash
        string role
    }
    VILLAGES {
        int id PK
        string current_name
        string english_name
        string governorate
        string municipality
    }
    VILLAGE_NAMES {
        int id PK
        int village_id FK
        string name
        string type
        string source
    }
    VILLAGE_LOCATIONS {
        int id PK
        int village_id FK
        real latitude
        real longitude
        string coordinates_source
    }
    NEIGHBORING_LOCATIONS {
        int id PK
        int village_id FK
        string neighbor_name
        real distance_km
    }
    POPULATION_RECORDS {
        int id PK
        int village_id FK
        int population
        string reference_date
        string source
    }
    VILLAGE_HISTORIES {
        int id PK
        int village_id FK
        string overview
    }
    HISTORICAL_EVENTS {
        int id PK
        int village_id FK
        string title
        int event_year
    }
    HERITAGE_SITES {
        int id PK
        int village_id FK
        string name
        string type
    }
    CULTURAL_ITEMS {
        int id PK
        int village_id FK
        string name
        string category
    }
    COMMUNITY_FACILITIES {
        int id PK
        int village_id FK
        string name
        string type
    }
    CROPS {
        int id PK
        string name
    }
    VILLAGE_CROPS {
        int village_id FK
        int crop_id FK
    }
    ECONOMIC_ACTIVITIES {
        int id PK
        string name
        string category
    }
    VILLAGE_ECONOMIC_ACTIVITIES {
        int village_id FK
        int activity_id FK
    }

    USERS ||--o{ VILLAGE_NAMES : submits_or_maintains
    VILLAGES ||--o{ VILLAGE_NAMES : has
    VILLAGES ||--o| VILLAGE_LOCATIONS : has
    VILLAGES ||--o{ NEIGHBORING_LOCATIONS : has
    VILLAGES ||--o{ POPULATION_RECORDS : records
    VILLAGES ||--o| VILLAGE_HISTORIES : has
    VILLAGES ||--o{ HISTORICAL_EVENTS : contains
    VILLAGES ||--o{ HERITAGE_SITES : contains
    VILLAGES ||--o{ CULTURAL_ITEMS : contains
    VILLAGES ||--o{ COMMUNITY_FACILITIES : contains
    VILLAGES ||--o{ VILLAGE_CROPS : linked_to
    CROPS ||--o{ VILLAGE_CROPS : assigned_to
    VILLAGES ||--o{ VILLAGE_ECONOMIC_ACTIVITIES : linked_to
    ECONOMIC_ACTIVITIES ||--o{ VILLAGE_ECONOMIC_ACTIVITIES : assigned_to
```

## Request logging and correlation

`middlewares/requestLogger.js` runs before the other application middleware. It
accepts an incoming `X-Request-ID` containing 1–100 characters from the set
`A-Z`, `a-z`, `0-9`, `.`, `_`, `:` and `-`; otherwise it generates a UUID.
The ID is returned in the `X-Request-ID` response header and included in error
responses as `requestId`.

`utils/logger.js` emits structured JSON logs with an ISO timestamp and level.

| Level | When                                                                 |
| ----- | -------------------------------------------------------------------- |
| INFO  | Completed HTTP responses below 400                                   |
| WARN  | Completed HTTP responses with status 400 or higher                   |
| ERROR | Server errors (status 500 or higher) handled by the error middleware |

Completion logs contain `requestId`, `method`, `path`, `statusCode` and
`durationMs`. Server error logs include a safe error code instead of the raw
exception message or stack. INFO and WARN go to stdout; ERROR goes to stderr.
A server error can produce both an ERROR entry and a WARN completion entry
with the same request ID.

Request bodies, authorization headers and query strings are not logged by
these middleware. This is not comprehensive redaction: paths and caller-supplied
request IDs must not contain secrets. Completion logging uses the response
`finish` event and does not cover every aborted connection. Logging is suppressed
in the test environment; `tests/requestLogger.test.js` verifies correlation,
log levels and exclusion of sensitive fields using mocked logger methods.

## Getting started

```bash
npm install
cp .env.example .env      # then fill in the values
npm run db:generate       # only when schema.js changed
npm run db:migrate
npm run seed:admin        # creates the first Admin
npm run dev
```

### Running with Docker Compose

Docker Desktop (Windows/macOS) or Docker Engine with the Compose plugin (Linux)
is required. Start Docker before running the following commands from the project
root. On Windows, Docker Desktop can use its WSL2 Linux backend.

1. Create `.env` from `.env.example` (`copy .env.example .env` in Windows CMD,
   or `cp .env.example .env` in a Unix shell). If `.env` already exists, keep it
   and update the required values instead of overwriting it.
2. Set a strong, unique `JWT_SECRET`. Generate one locally with Node.js, if
   installed: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   Set `ADMIN_USERNAME` (at most 15 characters), `ADMIN_EMAIL` and a strong
   `ADMIN_PASSWORD` if seeding an Admin. Replace all example credentials.
3. Ensure host port 3000 is free (stop any locally running API first).
4. Validate, build and start the service:

```bash
docker compose config --quiet
docker compose build
docker compose up -d
docker compose ps
docker compose logs --tail 80 api
```

The `api` service uses `node:24-bookworm-slim`, installs locked dependencies
with `npm ci --include=dev` and runs as the non-root `node` user. Build tools
support the native SQLite dependency; development dependencies are retained for
Drizzle migrations and tests. This is a project deployment image, not a
size-optimized or hardened production image.

Compose loads `.env` at runtime and sets `NODE_ENV=production`, `PORT=3000`
and `DB_FILE=/app/data/sqlite.db`. The Drizzle configuration uses `DB_FILE`
so migrations and the application target the same database. Startup applies
existing migrations before launching the server. The `.dockerignore` excludes
local secrets, database files, dependencies and Git metadata from the build
context; `.env.example` contains placeholders only.

The API is available at `http://localhost:3000/api/v1`. The published port is
bound to `127.0.0.1` for local access only. Public deployment would require
additional configuration, including HTTPS, restricted CORS and secret management.

Check the API and optionally seed the first Admin:

```bash
curl -i http://localhost:3000/api/v1/crops
docker compose exec api npm run seed:admin
```

The public endpoint should return `200 OK` with `success: true` and a `data`
array (empty on a fresh database). The seed script creates an Admin if absent;
it can promote an existing matching user, so use the intended account details.

#### Database persistence and lifecycle

The named volume `qaryati_data` is mounted at `/app/data`. Its SQLite database
is separate from the host's local database and survives container recreation.
Existing host data is not imported automatically.

```bash
docker compose down
docker compose up -d
```

Do not use `docker compose down -v` unless you intend to delete the database
volume and its data. A persistent volume is not a substitute for backups.

After changing `.env`, recreate the container with
`docker compose up -d --force-recreate`. After changing application code or
image dependencies, use `docker compose up -d --build`. Rotating `JWT_SECRET`
invalidates tokens signed with the previous key. Never commit real secrets.

#### Tests and deployment verification

Run the full test suite inside the running container:

```bash
docker compose exec -e NODE_ENV=test api npm test
```

The Jest environment uses `DB_FILE=:memory:`, a separate test JWT secret and
reduced bcrypt rounds, so tests do not use the persistent application database.

Verification on 2026-12-03 (Windows host, Docker Desktop with WSL2):

| Check                                               | Observed result                                        |
| --------------------------------------------------- | ------------------------------------------------------ |
| Compose validation and image build                  | Passed                                                 |
| Container startup and automatic migrations          | Passed                                                 |
| Public crop endpoint                                | HTTP 200, empty catalog on fresh database              |
| Admin seed                                          | Account created successfully                           |
| Persistence after `down` and `up -d`                | Re-running seed reported existing Admin, nothing to do |
| Local regression tests                              | 40/40 suites, 823/823 tests passed                     |
| Docker regression tests                             | 40/40 suites, 823/823 tests passed                     |
| Public API after JWT secret rotation and recreation | HTTP 200                                               |

The automated suite covers authentication and authorization with the test
secret. A separate live login/protected-endpoint test using the rotated runtime
secret was not performed. The persistence check used the seeded Admin account,
not a live authenticated API write.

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

The previously documented `/village-stats` route is not implemented in this API and is intentionally not listed as an available endpoint.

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
  "requestId": "example-request-123",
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
- Rate limits: 300 requests / 15 min for the whole API, 20 requests / 15 min on register, login and change-password (HTTP 429 `TOO_MANY_REQUESTS` when exceeded). The geocoding endpoint has its own limit of 10 requests / min (HTTP 429 `RATE_LIMIT_EXCEEDED`).
- CORS is configured through `CORS_ORIGIN` (`*` in the example file; restrict it in production).
- Request input is validated with zod before reaching controllers.

## Testing

```bash
npm test
```

823 tests (40 suites in the last successful full run) run against an in-memory SQLite database (`DB_FILE=:memory:`) with a reduced bcrypt cost. They include integration tests for auth, villages, village names and both request workflows, and unit tests for services with mocked repositories.

## Documentation

- API: `docs/qaryati.postman_collection.json` (import into Postman; variables `baseUrl` and `token`)
- Design decisions: `docs/adr/`
    - 0001 Change-request workflow
    - 0002 Hard delete with cascade, audit kept in history
    - 0003 Security configuration and JWT
    - 0004 History and Heritage module
    - 0005 Geocoding provider abstraction
    - 0006 Population consistency rules
    - 0007 Native SQL nearby search
    - 0008 Village read cache

---

# Geography & Location (Feature 2)

Village geography is stored separately from the village identity record, so
the identity data (names, governorate) and the location data can be reviewed
and corrected independently.

A village has at most one location record and any number of neighboring
locations.

| Location field       | Type   | Required | Notes                             |
| -------------------- | ------ | -------- | --------------------------------- |
| `latitude`           | number | yes      | -90 to 90                         |
| `longitude`          | number | yes      | -180 to 180                       |
| `coordinatesSource`  | text   | yes      | Where the coordinates come from   |
| `locationSummary`    | text   | yes      | Short structured description      |
| `terrain`            | text   | no       |                                   |
| `accessDescription`  | text   | no       | How to reach the village          |
| `elevationMeters`    | number | no       |                                   |
| `landAreaDunums`     | number | no       | Must be greater than 0            |
| `measurementsSource` | text   | no       | Source of elevation and land area |

| Neighboring field | Type   | Required | Notes                                                                                    |
| ----------------- | ------ | -------- | ---------------------------------------------------------------------------------------- |
| `neighborName`    | text   | yes      |                                                                                          |
| `neighborType`    | text   | no       | For example `village`, `town`, `city`                                                    |
| `direction`       | enum   | no       | `north`, `south`, `east`, `west`, `north-east`, `north-west`, `south-east`, `south-west` |
| `distanceKm`      | number | no       | Must be greater than 0                                                                   |
| `sourceInfo`      | text   | no       |                                                                                          |

## Who can do what

- **Reading** location data is public (no token).
- **Direct** create, update and delete are **Admin only**. A normal user gets
  `403`, a missing token gets `401`.
- A normal user changes data through a **request** (`create`, `update` or
  `delete`). The request waits for an Admin, who approves (the change is
  applied) or rejects it. See `docs/adr/0001-change-request-workflow.md`.

## Geography endpoints

All paths are relative to `http://localhost:3000/api/v1`.

### Direct endpoints (15)

| Method | Endpoint                                         | Description               | Access |
| ------ | ------------------------------------------------ | ------------------------- | ------ |
| GET    | `/villages/location/nearby`                      | Find nearby villages      | Public |
| GET    | `/villages/:villageId/location`                  | Get full village location | Public |
| GET    | `/villages/:villageId/location/coordinates`      | Get coordinates           | Public |
| GET    | `/villages/:villageId/location/summary`          | Get location summary      | Public |
| GET    | `/villages/:villageId/location/terrain`          | Get terrain               | Public |
| GET    | `/villages/:villageId/location/access`           | Get access description    | Public |
| GET    | `/villages/:villageId/location/measurements`     | Get elevation and area    | Public |
| POST   | `/villages/:villageId/location`                  | Create location           | Admin  |
| PUT    | `/villages/:villageId/location`                  | Update location (partial) | Admin  |
| DELETE | `/villages/:villageId/location`                  | Delete location           | Admin  |
| GET    | `/villages/:villageId/neighboring-locations`     | List neighboring places   | Public |
| GET    | `/villages/:villageId/neighboring-locations/:id` | Get one neighboring place | Public |
| POST   | `/villages/:villageId/neighboring-locations`     | Create neighboring place  | Admin  |
| PUT    | `/villages/:villageId/neighboring-locations/:id` | Update neighbor (partial) | Admin  |
| DELETE | `/villages/:villageId/neighboring-locations/:id` | Delete neighboring place  | Admin  |

### Request endpoints (10)

`/village-location-requests` and `/neighboring-location-requests` have the
same five endpoints each:

| Method | Endpoint       | Description                               | Access    |
| ------ | -------------- | ----------------------------------------- | --------- |
| POST   | `/`            | Submit a create / update / delete request | Logged in |
| GET    | `/mine`        | My own requests                           | Logged in |
| GET    | `/`            | List pending requests                     | Admin     |
| PATCH  | `/:id/approve` | Approve and apply the change              | Admin     |
| PATCH  | `/:id/reject`  | Reject the request                        | Admin     |

### External endpoint (1)

| Method | Endpoint                | Description                           | Access    |
| ------ | ----------------------- | ------------------------------------- | --------- |
| GET    | `/geocode?query=Nablus` | Place name to coordinates (Nominatim) | Logged in |

The ready-to-run Postman requests for all 26 endpoints are in
`docs/qaryati.postman_collection.json` (folders `Geography & Location` and
`External Geocoding`).

## Request and response examples

Send the token as `Authorization: Bearer <token>`.

**Create a location (Admin)** `POST /villages/1/location`

The village id comes from the URL only. Do not send `villageId` in the body:
unknown fields are rejected with `400`.

```json
{
  "latitude": 32.1536,
  "longitude": 35.2956,
  "coordinatesSource": "Survey of Palestine map sheet",
  "locationSummary": "Village south-east of Nablus",
  "terrain": "Hilly",
  "elevationMeters": 520,
  "landAreaDunums": 1200,
  "measurementsSource": "Municipal records"
}
```

Response `201`:

```json
{
  "success": true,
  "message": "Village location created successfully",
  "data": { "id": 1, "villageId": 1, "latitude": 32.1536, "...": "..." }
}
```

**Partial update (Admin)** `PUT /villages/1/location`

Send only the fields to change. The other fields keep their value. An empty
body is rejected with `400`.

```json
{ "terrain": "Mountainous", "elevationMeters": 540 }
```

**Nearby villages** `GET /villages/location/nearby?lat=32.15&lng=35.29&radiusKm=10&limit=20&offset=0`

`radiusKm` defaults to 10 (max 100), `limit` to 20 (max 100), `offset` to 0.
Results are sorted by distance:

```json
{
  "success": true,
  "message": "Nearby villages retrieved successfully",
  "data": [
    {
      "villageId": 1,
      "latitude": 32.1536,
      "longitude": 35.2956,
      "distanceKm": 0.66,
      "...": "..."
    }
  ],
  "pagination": { "limit": 20, "offset": 0, "count": 1 }
}
```

**Submit a request (any logged-in user)** `POST /village-location-requests`

In a request the village id **is** part of the body, together with `action`:

```json
{
  "action": "update",
  "villageId": 1,
  "data": { "terrain": "Mountainous" }
}
```

- `create`: needs the full `data` object.
- `update`: `data` is partial (at least one field).
- `delete`: no `data`.

For neighboring locations, `update` and `delete` also need
`neighboringLocationId`.

**Approve or reject (Admin)** `PATCH /village-location-requests/1/approve`

```json
{ "reviewNote": "Coordinates verified against the survey map" }
```

`reviewNote` is optional. A request that does not exist, or was already
processed, returns `400 REQUEST_NOT_FOUND`.

## Geography errors

Every error uses the unified format described in [Error model](#error-model)
(`success`, `status`, `code`, `message`, `path`, `errors[]`).

| Status | Code                              | When                                                  |
| ------ | --------------------------------- | ----------------------------------------------------- |
| 400    | `VALIDATION_FAILED`               | Invalid body, query or id; empty partial update       |
| 400    | `REQUEST_NOT_FOUND`               | Approve/reject a missing or already processed request |
| 401    | `AUTH_TOKEN_REQUIRED`             | No token on a protected endpoint                      |
| 403    | `FORBIDDEN`                       | A normal user calls an Admin endpoint                 |
| 404    | `VILLAGE_NOT_FOUND`               | The village does not exist                            |
| 404    | `VILLAGE_LOCATION_NOT_FOUND`      | The village has no location yet                       |
| 404    | `NEIGHBORING_LOCATION_NOT_FOUND`  | The neighboring location does not exist               |
| 409    | `VILLAGE_LOCATION_ALREADY_EXISTS` | Creating a second location for the same village       |
| 429    | `RATE_LIMIT_EXCEEDED`             | More than 10 geocode requests per minute              |

## External Geocoding Integration

The project integrates with Nominatim (OpenStreetMap) to convert a place name
into coordinates, so a contributor can fill `latitude` and `longitude` instead
of typing them.

`GET /api/v1/geocode?query=Beita` (token required, `query` is 2 to 200
characters)

```json
{
  "success": true,
  "message": "Location found",
  "data": {
    "latitude": 32.1536,
    "longitude": 35.2956,
    "displayName": "Beita, Nablus Governorate, West Bank",
    "provider": "nominatim",
    "cached": false
  }
}
```

`cached` is `true` when the answer came from the in-memory cache and the
provider was not called.

### How the integration is protected

| Protection     | Behavior                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rate limit     | 10 requests per minute per client IP on the endpoint (`429`)                                                                                           |
| Request pacing | At most one call per second to the provider (Nominatim policy). If the queue would wait more than 5 s the request fails fast with `503 GEOCODING_BUSY` |
| Timeout        | 5 s per provider call (`GEOCODER_TIMEOUT_MS`). A timeout returns `504 GEOCODING_TIMEOUT`                                                               |
| Retry          | Up to 2 retries (`GEOCODER_MAX_RETRIES`) with exponential backoff (500 ms, then 1 s), only for errors that can succeed on retry                        |
| Cache          | In-memory, 24 hours, at most 500 entries. Also caches "not found" results                                                                              |
| De-duplication | Identical concurrent queries share one provider call                                                                                                   |
| Abstraction    | The service only needs a provider with a `geocode()` method, so Nominatim can be replaced                                                              |

Code layout:

- `services/geocoding/nominatimProvider.js`: the only file that knows Nominatim
- `services/geocoding/geocodingService.js`: cache, pacing, timeout, retry
- `services/geocoding/geocodingError.js`: error type (extends `AppError`)
- `services/geocoding/index.js`: the configured singleton
- `controllers/geocodingController.js`, `middlewares/geocodeRateLimiter.js`

### Geocoding errors

| Status | Code                     | When                                      |
| ------ | ------------------------ | ----------------------------------------- |
| 400    | `VALIDATION_FAILED`      | `query` missing, too short or too long    |
| 401    | `AUTH_TOKEN_REQUIRED`    | No token                                  |
| 404    | `LOCATION_NOT_GEOCODED`  | The provider found nothing for the query  |
| 429    | `RATE_LIMIT_EXCEEDED`    | Endpoint limit reached                    |
| 502    | `GEOCODING_BAD_RESPONSE` | The provider returned an invalid response |
| 503    | `GEOCODING_BUSY`         | Too many queued provider calls            |
| 504    | `GEOCODING_TIMEOUT`      | The provider did not answer in time       |

The external provider is not a source of permanent village data. Coordinates
found this way must be verified, and stored through the normal workflow with an
appropriate `coordinatesSource`.

### Geocoding environment variables

All are optional (defaults shown) and are not listed in `.env.example`.

| Variable                 | Default                             | Description                |
| ------------------------ | ----------------------------------- | -------------------------- |
| `GEOCODER_USER_AGENT`    | `qaryati-app/1.0 (student project)` | Identifies the application |
| `GEOCODER_COUNTRY_CODES` | `ps`                                | Country code filter        |
| `GEOCODER_TIMEOUT_MS`    | `5000`                              | Request timeout            |
| `GEOCODER_MAX_RETRIES`   | `2`                                 | Number of retries          |

## Feature 2 testing

- Unit tests: `tests/unit/villageLocationService.test.js`,
  `neighboringLocationService.test.js`, `geocodingService.test.js`,
  `nominatimProvider.test.js`
- Integration tests: `tests/geography.test.js` (direct endpoints),
  `villageLocationRequest.test.js` and `neighboringLocationRequest.test.js`
  (request workflow), `geocodingRateLimiter.test.js`

```bash
npx jest tests/geography.test.js tests/villageLocationRequest.test.js tests/neighboringLocationRequest.test.js tests/geocodingRateLimiter.test.js --runInBand
npm test
```

---

# Population Records (Feature 3)

Each village keeps a **history** of population records. A record is one
measurement: a value, the date it refers to, and where it comes from.

| Field             | Type    | Required | Rule                                                   |
| ----------------- | ------- | -------- | ------------------------------------------------------ |
| `population`      | integer | yes      | 0 to 1,000,000                                         |
| `referenceDate`   | text    | yes      | `YYYY-MM-DD`, a real date, from 1800-01-01 up to today |
| `datePrecision`   | enum    | no       | `year` or `day` (default `day`)                        |
| `source`          | text    | yes      | 2 to 200 characters                                    |
| `sourceReference` | text    | no       | Up to 500 characters. Send `""` on update to clear it  |
| `notes`           | text    | no       | Up to 1000 characters. Send `""` on update to clear it |

## Population endpoints

All paths are relative to `http://localhost:3000/api/v1`.

| Method | Endpoint                                  | Description                    | Access    |
| ------ | ----------------------------------------- | ------------------------------ | --------- |
| GET    | `/villages/:villageId/population`         | Population history (paginated) | Public    |
| GET    | `/villages/:villageId/population/latest`  | Most recent record             | Public    |
| GET    | `/villages/:villageId/population/:id`     | One record                     | Public    |
| POST   | `/villages/:villageId/population`         | Add a record                   | Admin     |
| PUT    | `/villages/:villageId/population/:id`     | Update a record (partial)      | Admin     |
| DELETE | `/villages/:villageId/population/:id`     | Delete a record                | Admin     |
| POST   | `/population-record-requests`             | Submit create/update/delete    | Logged in |
| GET    | `/population-record-requests/mine`        | My requests                    | Logged in |
| GET    | `/population-record-requests`             | Pending requests               | Admin     |
| PATCH  | `/population-record-requests/:id/approve` | Approve and apply              | Admin     |
| PATCH  | `/population-record-requests/:id/reject`  | Reject                         | Admin     |

History query: `from`, `to` (`YYYY-MM-DD`, `from` must not be after `to`),
`order` (`asc` default, or `desc`), `page` (default 1), `limit` (default 20,
max 100). The response has `data` and `pagination`
(`page`, `limit`, `total`, `totalPages`).

A request body looks like the Geography one: `action`, `villageId`, and for
`update` / `delete` also `populationRecordId`.

```json
{
  "action": "create",
  "villageId": 1,
  "data": {
    "population": 2450,
    "referenceDate": "2017-01-01",
    "datePrecision": "year",
    "source": "Palestinian Central Bureau of Statistics",
    "sourceReference": "Census 2017"
  }
}
```

## Validation and consistency rules

Beyond the field rules above, the service protects the quality of the history:

- **One record per village and date.** A second record for the same date is
  rejected with `409 POPULATION_RECORD_ALREADY_EXISTS`.
- **Plausible changes only.** Compared with the previous and next record of the
  same village, a value more than 4 times larger or smaller than a neighbor is
  rejected with `400 POPULATION_INCONSISTENT` (the neighbor's date and value are
  in `errors[]`).
- **Re-checked on approval.** The rules run again when an Admin approves a
  request, because the history may have changed since it was submitted.
- **No duplicate pending requests.** A similar request that is still waiting
  returns `409 POPULATION_REQUEST_ALREADY_PENDING`.
- **Atomic writes.** A change and its history row are written in one database
  transaction, so they succeed or fail together.

## Population errors

| Status    | Code                                 | When                                                       |
| --------- | ------------------------------------ | ---------------------------------------------------------- |
| 400       | `VALIDATION_FAILED`                  | Invalid body, query or id                                  |
| 400       | `POPULATION_INCONSISTENT`            | Value too far from neighboring records                     |
| 400       | `REQUEST_NOT_FOUND`                  | Approve/reject a missing or processed request              |
| 401 / 403 | `AUTH_TOKEN_REQUIRED` / `FORBIDDEN`  | Missing token / not an Admin                               |
| 404       | `VILLAGE_NOT_FOUND`                  | The village does not exist                                 |
| 404       | `POPULATION_RECORD_NOT_FOUND`        | The record does not exist (or no record yet for `/latest`) |
| 409       | `POPULATION_RECORD_ALREADY_EXISTS`   | Same village and date already recorded                     |
| 409       | `POPULATION_REQUEST_ALREADY_PENDING` | A similar request is already waiting                       |

## Feature 3 testing

- Integration: `tests/populationApi.test.js`

```bash
npx jest tests/populationApi.test.js --runInBand
```

---

# History and Heritage (Feature 4)

Each village can have a history overview, dated historical events, heritage sites (landmarks) and cultural items. Every record can carry a `source`. Reading is public. Direct writes are Admin only. Users submit change requests and an Admin approves or rejects them (see ADR 0001 and ADR 0004).

## History and Heritage endpoints

All paths are relative to `http://localhost:3000/api/v1`.

| Entity            | Public read                                                             | Admin write                      | Requests                     |
| ----------------- | ----------------------------------------------------------------------- | -------------------------------- | ---------------------------- |
| Village history   | `GET /villages/:villageId/history`                                      | `PUT`, `DELETE` on the same path | `/village-history-requests`  |
| Historical events | `GET /villages/:villageId/events` and `/events/:eventId`                | `POST`, `PUT`, `DELETE`          | `/historical-event-requests` |
| Heritage sites    | `GET /villages/:villageId/heritage-sites` and `/heritage-sites/:siteId` | `POST`, `PUT`, `DELETE`          | `/heritage-site-requests`    |
| Cultural items    | `GET /villages/:villageId/cultural-items` and `/cultural-items/:itemId` | `POST`, `PUT`, `DELETE`          | `/cultural-item-requests`    |
| Summary report    | `GET /villages/:villageId/heritage-summary`                             | none                             | none                         |

Request endpoints (the same five for every entity):

| Method | Endpoint       | Description                               | Access    |
| ------ | -------------- | ----------------------------------------- | --------- |
| POST   | `/`            | Submit a create / update / delete request | Logged in |
| GET    | `/mine`        | My own requests                           | Logged in |
| GET    | `/`            | List pending requests                     | Admin     |
| PATCH  | `/:id/approve` | Approve and apply the change              | Admin     |
| PATCH  | `/:id/reject`  | Reject the request                        | Admin     |

The village history has one overview per village. `PUT` creates it the first time (`201`) and replaces it later (`200`).

Allowed values:

| Field                    | Values                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| Heritage site `type`     | `archaeological_site`, `traditional_building`, `spring`, `religious_site`, `viewpoint`, `other` |
| Cultural item `category` | `craft`, `food`, `agricultural_practice`, `other`                                               |
| Event `eventYear`        | integer from 1 to 2100                                                                          |

List endpoints support `page`, `limit` (max 100), `search`, `sortBy` and `order`. Extra filters: events `fromYear` and `toYear`, heritage sites `type`, cultural items `category`.

## Conflicts

Duplicates are never overwritten silently. They return `409` and are checked again when an Admin approves a request.

| Entity           | Duplicate rule                           | Code                              |
| ---------------- | ---------------------------------------- | --------------------------------- |
| Heritage site    | same name (ignoring case) in the village | `HERITAGE_SITE_ALREADY_EXISTS`    |
| Historical event | same title and year in the village       | `HISTORICAL_EVENT_ALREADY_EXISTS` |
| Cultural item    | same name and category in the village    | `CULTURAL_ITEM_ALREADY_EXISTS`    |
| Village history  | one overview per village                 | `VILLAGE_HISTORY_ALREADY_EXISTS`  |

Other errors: `400 VALIDATION_FAILED`, `401 AUTH_TOKEN_REQUIRED`, `403 FORBIDDEN`, `404 VILLAGE_NOT_FOUND`, `404 HERITAGE_SITE_NOT_FOUND`, `404 HISTORICAL_EVENT_NOT_FOUND`, `404 CULTURAL_ITEM_NOT_FOUND`, `404 VILLAGE_HISTORY_NOT_FOUND`, `404 REQUEST_NOT_FOUND`.

## Native SQL report

`GET /villages/:villageId/heritage-summary` is built with a native SQL query (`repositories/heritageSummaryRepository.js`). It counts heritage sites, events and cultural items, returns the first and last event year, checks if a history overview exists, and groups counts by heritage type and by cultural category. Values are always passed as bound parameters. The rest of the project uses Drizzle ORM.

## History and Heritage indexes

| Index                                                         | Used for                                      |
| ------------------------------------------------------------- | --------------------------------------------- |
| `idx_historical_events_village_year (village_id, event_year)` | Events of a village, year range, sort by year |
| `idx_heritage_sites_village_type (village_id, type)`          | Sites of a village filtered by type           |
| `idx_cultural_items_village_category (village_id, category)`  | Items of a village filtered by category       |
| unique `village_histories.village_id`                         | One overview per village                      |

## Feature 4 testing

- Integration: `tests/heritageSite.test.js`, `historicalEvent.test.js`, `culturalItem.test.js`, `villageHistory.test.js`, `heritageSummary.test.js`
- Unit: `tests/unit/heritageSiteService.test.js`, `heritageSiteRequestService.test.js`, `historicalEventService.test.js`, `culturalItemService.test.js`, `villageHistoryService.test.js`, `villageHistoryRequestService.test.js`

```bash
npx jest tests/heritageSite.test.js tests/historicalEvent.test.js tests/culturalItem.test.js tests/villageHistory.test.js tests/heritageSummary.test.js --runInBand
```

---

# Agriculture, Local Economy and Community Facilities (Feature 5)

This feature records crops, local economic activities and community facilities
as village knowledge, not as a municipal service or complaint management system.
Reading is public; all writes require an Admin JWT. Feature 5 does not expose a
User change-request workflow.

## Data model and validation

| Table                         | Purpose and constraints                                                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `crops`                       | Crop catalog; unique name, trimmed, 1–100 characters                                                                                                         |
| `village_crops`               | Many-to-many village/crop links; composite primary key (`villageId`, `cropId`)                                                                               |
| `economic_activities`         | Activity catalog; unique name, trimmed, 1–100 characters; required category                                                                                  |
| `village_economic_activities` | Many-to-many village/activity links; composite primary key (`villageId`, `activityId`); optional description (max 1000) and source (max 500)                 |
| `community_facilities`        | Facilities belonging to a village; unique village/name pair; required name (1–100) and type (1–50); optional nullable description and source (max 1000 each) |

Economic activity categories: `CRAFT`, `INDUSTRY`, `TRADE`, `SERVICE`, `OTHER`.
Facility type is free text, for example `school`, `clinic` or `library`.
IDs must be positive integers. Facility creation requires a numeric `villageId`;
partial facility updates must contain at least one field. Facility bodies reject
unknown fields. Foreign keys enforce relationships and cascade village deletion
to its links and facilities. Catalog names and facility name uniqueness are
case-sensitive. Sources are optional; missing provenance is not automatically
verified or inferred.

## Feature 5 endpoints

All paths are relative to `http://localhost:3000/api/v1`.

| Method | Endpoint                                                     | Description                               | Access |
| ------ | ------------------------------------------------------------ | ----------------------------------------- | ------ |
| GET    | `/crops`                                                     | List crop catalog                         | Public |
| GET    | `/crops/:cropId`                                             | Get a crop                                | Public |
| GET    | `/villages/:villageId/crops`                                 | List village crops                        | Public |
| POST   | `/admin/crops`                                               | Create a crop                             | Admin  |
| POST   | `/admin/villages/:villageId/crops/:cropId`                   | Link a crop                               | Admin  |
| DELETE | `/admin/villages/:villageId/crops/:cropId`                   | Remove a crop link                        | Admin  |
| GET    | `/economic-activities`                                       | List activity catalog                     | Public |
| GET    | `/economic-activities/:activityId`                           | Get an activity                           | Public |
| GET    | `/villages/:villageId/economic-activities`                   | List village activities                   | Public |
| POST   | `/admin/economic-activities`                                 | Create an activity                        | Admin  |
| POST   | `/admin/villages/:villageId/economic-activities/:activityId` | Link an activity with optional provenance | Admin  |
| DELETE | `/admin/villages/:villageId/economic-activities/:activityId` | Remove an activity link                   | Admin  |
| GET    | `/villages/:villageId/facilities`                            | List village facilities                   | Public |
| GET    | `/facilities/:facilityId`                                    | Get a facility                            | Public |
| POST   | `/admin/facilities`                                          | Create a facility                         | Admin  |
| PATCH  | `/admin/facilities/:facilityId`                              | Partially update a facility               | Admin  |
| DELETE | `/admin/facilities/:facilityId`                              | Delete a facility                         | Admin  |

There are 17 endpoints (8 public, 9 Admin). Removing a crop or activity link
does not delete the catalog entry. Catalog update/delete endpoints are not
provided. Existing villages with no linked records return empty lists.

## Request and response examples

Send `Authorization: Bearer <token>` on Admin endpoints. Examples below use
illustrative IDs; replace them with existing records when testing.

**Create crop:** `POST /admin/crops`

```json
{ "name": "Olives" }
```

**Create economic activity:** `POST /admin/economic-activities`

```json
{ "name": "Traditional Pottery", "category": "CRAFT" }
```

**Link activity:** `POST /admin/villages/1/economic-activities/1`

```json
{ "description": "Traditional handmade pottery", "source": "Village records" }
```

Crop link requests require no body. Activity link metadata is optional.

**Create facility:** `POST /admin/facilities`

```json
{
  "villageId": 1,
  "name": "Village School",
  "type": "school",
  "description": "Public school",
  "source": "Local survey"
}
```

Example `201` response:

```json
{
  "success": true,
  "message": "Community facility created successfully",
  "data": {
    "id": 1,
    "villageId": 1,
    "name": "Village School",
    "type": "school",
    "description": "Public school",
    "source": "Local survey",
    "createdAt": "2026-12-03T10:00:00.000Z"
  }
}
```

Reads, updates and deletes return `200`; creates and links return `201`.
Successful responses contain `success` and `data`; writes also include `message`.

## Facility pagination, filtering and sorting

`GET /villages/1/facilities?type=school&page=1&limit=10&sortBy=name&order=asc`

| Parameter | Rule                                  |
| --------- | ------------------------------------- |
| `type`    | Optional exact type filter            |
| `page`    | Positive integer, default 1           |
| `limit`   | Positive integer, default 10, max 100 |
| `sortBy`  | `name` (default), `type`, `createdAt` |
| `order`   | `asc` (default) or `desc`             |

The response contains `success`, `page`, `limit`, `total`, `totalPages`,
`sortBy`, `order`, `data`, and `type` when supplied. The repository reads the
page and matching count within one transaction, with a stable ID tie-breaker
for sorting. Crop and activity lists are not paginated.

## Feature 5 errors and consistency

Errors follow the unified [Error model](#error-model), including `requestId`.

| Status | Code                                                             | When                                                    |
| ------ | ---------------------------------------------------------------- | ------------------------------------------------------- |
| 400    | `INVALID_ID`                                                     | Invalid ID parsed by crop or facility controllers       |
| 400    | `VALIDATION_FAILED`                                              | Invalid body, economy path parameters or facility query |
| 401    | `AUTH_TOKEN_REQUIRED`, `INVALID_TOKEN`                           | Missing or invalid JWT                                  |
| 403    | `FORBIDDEN`                                                      | Non-Admin attempts a write                              |
| 404    | `VILLAGE_NOT_FOUND`                                              | Referenced village does not exist                       |
| 404    | `CROP_NOT_FOUND`, `ACTIVITY_NOT_FOUND`, `FACILITY_NOT_FOUND`     | Requested resource does not exist                       |
| 404    | `VILLAGE_CROP_NOT_FOUND`, `VILLAGE_ACTIVITY_NOT_FOUND`           | Link to remove does not exist                           |
| 409    | `CROP_ALREADY_EXISTS`, `ACTIVITY_ALREADY_EXISTS`                 | Duplicate catalog name                                  |
| 409    | `VILLAGE_CROP_ALREADY_EXISTS`, `VILLAGE_ACTIVITY_ALREADY_EXISTS` | Duplicate village link                                  |
| 409    | `FACILITY_ALREADY_EXISTS`                                        | Duplicate facility name within a village                |

Service checks reject missing references and duplicates; database unique and
foreign-key constraints also protect integrity. The facility village/name unique
index and village/type indexes support lookups and filtering. Composite link
primary keys support village-based lookups. No additional cache is used for
Feature 5; there is no measured module-specific bottleneck requiring one.

## Feature 5 testing and API documentation

Integration tests cover public reads, Admin writes, authorization, validation,
missing resources, duplicate records, linking/unlinking, facility pagination
and database uniqueness. Service unit tests exercise business rules with
mocked repositories. Run the full suite with:

```bash
npm test
```

Import `docs/qaryati.postman_collection.json` into Postman. The `Agriculture`,
`Local Economy` and `Community Facilities` folders document all 17 endpoints,
including request bodies and illustrative success/error responses. Set `baseUrl`
and authenticate as an Admin for protected requests; the forbidden-response
examples use a normal User token (`userToken`). Examples are documentation,
not a recorded live Postman test run.
