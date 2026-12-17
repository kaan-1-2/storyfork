# SF-01 — Establish the Runnable Foundation, Database, and Tooling

## Outcome

A teammate can clone the repository, prepare an empty PostgreSQL 18 database, install dependencies, apply migrations, seed the demo, and run a React/Express application using documented commands. This is the shared foundation, not implementation of the remaining product features.

## Dependencies and required reading

No prerequisite issue. Read `README.md`, `docs/product-scope.md`, `docs/collaboration.md`, `docs/api-contract.md`, `docs/database-design.md`, `docs/ui-specification.md`, and `docs/demo-guide.md`. Treat their agreed stack and payloads as the baseline. Resolve genuine contradictions through a reviewed documentation change.

## Implementation tasks

- [ ] Create root npm workspaces for frontend and backend, JavaScript ES modules, a root lockfile, Node 24 engine configuration, and deterministic clean-install behavior.
- [ ] Initialize React/Vite/Tailwind/React Router and Express. Supply a minimal shell, navigation placeholders, health request display, and not-found/error handling; do not mark feature pages complete.
- [ ] Configure frontend `/api` development proxy to Express, root `.env` loading, production static assets and SPA fallback after API routes. Validate required environment settings without logging secrets.
- [ ] Build the PostgreSQL 18 connection layer and versioned migration runner with history tracking. Implement all baseline tables/constraints/indexes from database design, including sessions and idempotency storage.
- [ ] Implement repeatable demo seeds: admin and two members with environment-provided passwords, a two-ending published branching graph, an editable draft, two official openings, and a multi-author community tree. Shared password hashing must match SF-02.
- [ ] Establish safe error/response helpers, request IDs, JSON body limits, `GET /api/v1/health`, and `GET /api/v1/catalogue`. The catalogue defines genres and a small bundled cover set with attribution.
- [ ] Add ESLint/Prettier and root scripts `dev`, `build`, `start`, `lint`, `format:check`, `test`, `test:integration`, `db:migrate`, `db:seed:demo`. Separate test DB settings and refuse destructive test setup against the regular DB.
- [ ] Add CI for clean installation, lint/format, tests backed by PostgreSQL 18 (`postgres:18`), and build. Initial tests must meaningfully check health/error behavior and migration/seed repeatability; do not use empty passing tests.
- [ ] Replace planned setup steps with exact tested Windows instructions plus a PostgreSQL 18 container alternative using its correct `/var/lib/postgresql` volume mount and a fresh dedicated volume. Document preservation/upgrade steps for any existing older-major data directory. Record package versions/ports, account emails, expected outputs, test DB preparation, and production commands. Preserve secret-free `.env.example`.

## Integration boundaries

Provide a reusable transaction helper, parameterized repository queries, catalogue validation, safe errors, and consistent route mounting for later owners. Coordinate session-table format and password hashing with SF-02. Reserve final feature folders without inventing conflicting routes or fake feature responses.

## Acceptance criteria

- [ ] Clean installation, migrations, demo seed, and dev startup succeed on a fresh checkout using only the guide.
- [ ] Running migrations and demo seed again creates no duplicate baseline data and preserves unrelated records.
- [ ] Frontend calls its own backend health/catalogue; database outage yields safe 503 rather than a misleading healthy response.
- [ ] Production build/start serves nested SPA routes and retains JSON 404s for unknown `/api/v1` paths.
- [ ] Database constraints reject cross-story choices and cross-opening parent/bookmark references using real DB tests.
- [ ] Required checks run in CI and locally; all later issue owners have usable shared tooling.
- [ ] No secrets, generated dependencies, undocumented global tools, or unexecuted-pass claims are committed.

## Required validation and handoff

Record Node/npm/PostgreSQL versions, exact commands, and actual outcomes. Exercise empty-DB setup, repeated seed, invalid FK insert, DB outage, API 404, deep-link reload, and production build. Include the resulting setup guide and baseline schema in the PR. Leave SF-02–SF-12 open; the scaffold does not fulfill their acceptance criteria.
