# Qaryati API - Project Overview

Qaryati is a layered Node.js/Express backend API for Palestinian villages knowledge management, backed by PostgreSQL[cite: 2, 4].

---

## Directory Structure

- config/: Database connections (pg) and environment configurations[cite: 4, 5].
- controllers/: Handles HTTP requests, input validation, and API responses[cite: 4].
- models/: Defines data schemas and database entity structures.
- repositories/: Handles direct database operations (ORM / Raw SQL queries)[cite: 4].
- services/: Contains core business logic and external API integrations[cite: 3, 4, 5].
- routes/: API endpoint definitions (e.g., /api/v1/...)[cite: 4, 6].
- middlewares/: Express middlewares (Auth JWT, rate limiting, error handling)[cite: 4, 5, 6].
- utils/: Helper functions, error classes, and logging utilities[cite: 5].
- tests/: Unit and integration test suites[cite: 5].

---

## Configuration Files

- index.js: Server entry point.
- .env: Stores local sensitive variables (DB credentials, secret keys)[cite: 5].
- .gitignore: Prevents uploading node_modules/ and .env to Git repositories[cite: 5].
- .eslintrc.json: Enforces code quality rules and catches syntax errors[cite: 5].
- .prettierrc: Enforces consistent code formatting across all team members[cite: 5].
- .prettierignore: Excludes specific files/folders from automatic formatting.

---

## Commands and Scripts

### Setup Commands

- npm init -y
  - Purpose: Initializes package.json with default settings.
  - Usage: Run once at project initialization.
- npm install express dotenv cors pg
  - Purpose: Installs core server runtime packages (Express framework, environment loader, CORS handler, PostgreSQL driver)[cite: 4].
  - Usage: Run during setup or after cloning the repository.
- npm install -D nodemon eslint prettier eslint-config-prettier eslint-plugin-prettier
  - Purpose: Installs dev-only tools for auto-reloading, linting, and formatting.
  - Usage: Run during initial developer setup.

### NPM Scripts

- start: npm start - Runs the server in production mode (node index.js).
- dev: npm run dev - Runs the server with auto-reload on file changes (nodemon index.js).
- lint: npm run lint - Scans codebase for quality and style issues using ESLint.
- lint:fix: npm run lint:fix - Automatically fixes fixable ESLint errors.
- format: npm run format - Formats all code files based on .prettierrc rules.
### Workflow for Database Changes

Whenever you need to modify or create database tables:

1. Update or define models in `db/schema.js`.
2. Run `npm run db:generate` to produce the SQL migration scripts.
3. Run `npm run db:migrate` to execute the SQL scripts and update `sqlite.db`.
4. Commit both `db/schema.js` and the newly generated files in the `./drizzle` folder to Git.