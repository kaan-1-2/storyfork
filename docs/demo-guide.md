# Setup and Demo Guide

## Available application

The application supplies the connection screen, health/catalogue API, migrations, demo seed, authentication, branching-story editor/reader, official-opening administration, community reading/writing, private library, contribution management, and author statistics. See [SF-10 integration results](testing-results.md) and the [repeatable acceptance replay](integration/sf-10-replay.md) for executed checks and remaining blockers. Final integration acceptance still depends on SF-12; deployment acceptance belongs to SF-11. See [authentication integration](authentication.md), [community UI verification](sf-08-verification.md), and [personal-area verification](sf-09-verification.md) for feature-specific behavior and executed checks.

## Required environment

- Node.js 24 and its bundled npm.
- PostgreSQL 18.x with separate development and test databases.
- Git and a modern browser.
- An untracked root `.env` copied from `.env.example`, with a real local database URL, a random session secret, and explicit demo account passwords. Never commit it.

PostgreSQL 18 is the shared major version for local development, integration CI, and deployment. Use an available 18.x maintenance release and record the actual server version in verification evidence; the patch number may differ between machines. Confirm the server with `SHOW server_version;` in psql, not only `psql --version` (the client version). CI uses `postgres:18`; do not substitute `latest` or require PostgreSQL 17 checks. Changing this standard requires a coordinated setup/CI/documentation update.

## 1. Install dependencies

Clone the repository and enter its root folder. Check `node --version` is 24.x and `npm --version` is 11.x. There is one npm workspace lockfile; do not run separate ordinary installs inside frontend/backend or create additional lockfiles.

```powershell
git clone https://github.com/kaan-1-2/storyfork.git
cd storyfork
npm ci
Copy-Item .env.example .env
```

If PowerShell blocks the npm PowerShell shim, use `npm.cmd` for the same commands. `npm ci` is for existing checkouts; maintainers run `npm install` only when deliberately changing dependencies and commit the resulting root lockfile.

## 2. Prepare PostgreSQL on Windows

Install PostgreSQL 18 using its official installer, retaining the administrator password you choose. The following commands assume the default binary directory; adjust the installation path if necessary. Start the PostgreSQL Windows service if the installer has not started it.

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -U postgres -d postgres
```

Inside psql, run the following once. `\password` prompts for a local password without putting it in command history. Choose your own value and use it in `.env`.

```sql
CREATE ROLE storyfork LOGIN;
\password storyfork
CREATE DATABASE storyfork OWNER storyfork;
CREATE DATABASE storyfork_test OWNER storyfork;
\q
```

The application role owns only these databases; the backend does not need the PostgreSQL administrator account. If these names already exist, inspect them instead of deleting/replacing existing databases. The migration and seed scripts never create/drop a database.

### PostgreSQL 18 container alternative

With Docker Desktop running, set an untracked shell variable to a local password, then start a dedicated container:

```powershell
$env:POSTGRES_PASSWORD = Read-Host 'Choose a local PostgreSQL password'
docker run --name storyfork-postgres -e POSTGRES_USER=storyfork -e POSTGRES_PASSWORD -e POSTGRES_DB=storyfork -p 127.0.0.1:5432:5432 -v storyfork_pg18data:/var/lib/postgresql -d postgres:18
docker exec storyfork-postgres pg_isready -U storyfork -d storyfork
docker exec storyfork-postgres createdb -U storyfork -O storyfork storyfork_test
Remove-Item Env:POSTGRES_PASSWORD
```

Wait for pg_isready to report accepting connections before creating the test database. Run the creation commands only once. Restart an existing container with `docker start storyfork-postgres`; the named volume preserves its data. If port 5432 is already occupied, use a different host port (for example 55432) and update both database URLs. Do not remove an existing volume to repair a configuration error.

The [official PostgreSQL image](https://hub.docker.com/_/postgres) uses `/var/lib/postgresql/18/docker` for its default data directory and `/var/lib/postgresql` as the volume mount in version 18. The example uses a dedicated `storyfork_pg18data` volume for a fresh installation. An existing PostgreSQL 17 data directory cannot be upgraded by changing the image tag: preserve it, back up the database, and use a documented dump/restore or PostgreSQL upgrade procedure into 18. If an older container already has the example name, use a different name/port for the new instance and update every subsequent command and both database URLs accordingly. Existing native PostgreSQL 18 data needs no migration for this standardization.

## 3. Configure the environment

Edit the root `.env` with:

| Variable               | Required value                                                                 |
| ---------------------- | ------------------------------------------------------------------------------ |
| `NODE_ENV`             | `development` locally; `production` on a live server                           |
| `PORT`                 | Backend port, default 3000; Vite reads it for the development proxy            |
| `DATABASE_URL`         | `postgresql://storyfork:<URL-encoded-password>@127.0.0.1:5432/storyfork`       |
| `TEST_DATABASE_URL`    | Same local server, separate database named `storyfork_test`                    |
| `SESSION_SECRET`       | Random secret of at least 32 characters; never use the example placeholder     |
| `PUBLIC_ORIGIN`        | `http://127.0.0.1:5173` locally; exact HTTPS origin in production              |
| `DEMO_ADMIN_EMAIL`     | Defaults to `admin@example.test`; keep stable after first seeding              |
| `DEMO_ADMIN_PASSWORD`  | Your chosen 8–72 UTF-8 byte password, replacing the placeholder                |
| `DEMO_MEMBER_PASSWORD` | Your chosen 8–72 UTF-8 byte password for both demo members                     |
| `HOST`                 | Optional bind address; defaults to 127.0.0.1 locally and 0.0.0.0 in production |

Generate a session secret with `node -e "console.log(require('node:crypto').randomBytes(40).toString('base64url'))"` and paste it directly into the private file. Encode special characters in URL passwords (for example, `@` becomes `%40`). Do not prefix database/session settings with `VITE_`: that prefix is reserved for intentionally public frontend values.

## 4. Migrate, seed, and run

```text
npm ci
npm run db:migrate
npm run db:seed:demo
npm run dev
```

Open `http://127.0.0.1:5173`. Vite runs on port 5173 and proxies `/api` to the backend on port 3000 (or your PORT setting). The unlisted `/status` page calls GET `/api/v1/health` and `/api/v1/catalogue`; a real database failure returns 503. Stop both dev processes with Ctrl+C. Root environment loading is independent of the current workspace directory.

`db:migrate` applies ordered SQL files, records checksums, and reports already-applied migrations without duplicating tables. `db:seed:demo` inserts stable fixtures transactionally and prints only account emails, content names, and IDs. Repeated seeding brings the text, covers, and choices of the five bundled branching stories up to date; it does not overwrite passwords or any other content, or restore deleted fixtures. Do not change the initial demo account identities after seeding; a conflicting email/role aborts the transaction.

## Validation commands

### Authentication walkthrough

1. Open the exact development origin configured in `.env` (normally `http://127.0.0.1:5173`). Use Create account, or sign in with the seeded `mira@example.test` / `rowan@example.test` and your private `DEMO_MEMBER_PASSWORD`.
2. Refresh the page and open the account link beside Sign out; verify that account details remain available. Sign out and confirm protected pages lead to login with a safe return path.
3. Use the same login form with `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD`. Admin navigation appears only for the administrator and opens official-opening management/moderation. See [SF-06 verification](sf-06-verification.md).
4. Keep two browser profiles separate when checking member/admin roles. Never paste live passwords into reports or screenshots. Existing demo passwords are not overwritten by reseeding; use the credentials from their first creation.

The [authentication guide](authentication.md) documents CSRF, middleware reuse, session expiry, and rate limits. Production session cookies require HTTPS plus a correctly configured trusted proxy. Add `TRUST_PROXY=false` locally; permitted deployment values are described in that guide.

### Community walkthrough (SF-08)

1. Open Write together (`/community`) without signing in. Search/filter the seeded openings and read The Last Train at 03:17. Read this path follows an existing branch; Write a new continuation creates another child of the selected position.
2. Sign in as `mira@example.test` using the private seed password. From the opening, publish a new title and 80–3000 characters of text. Copy its resulting part URL and reload it.
3. In another browser profile, sign in as `rowan@example.test`. Open that URL and add a continuation. Return to Opening and write an alternative first part. Reload both URLs and verify each part's author and position.
4. In the first profile, the continued parent no longer offers editing. Removing that parent after confirmation leaves a placeholder and preserves the second member's text. Use disposable demo content for removal/moderation checks.
5. Mark a new leaf as an ending and confirm it cannot be continued. A form at part 20 must be an ending. Alternatives remain accessible from earlier positions.
6. While writing, switching an alternatives page preserves the draft. Choosing another parent asks whether to discard it. A failed create keeps the original text/request for explicit retry; re-authentication never submits it automatically. Copy valuable text before intentionally reloading or leaving the application.

See [SF-08 verification and handoff](sf-08-verification.md) for its original reading/writing checks. SF-09 now connects that action slot to persistent bookmarks.

### Personal area walkthrough (SF-09)

1. As member A, open a published branching story and choose Add to favorites. Reload and verify Remove favorite is shown. Open Library → Favorites, follow View story, and remove/re-add the favorite.
2. Read an official opening or a continuation and choose Save this position. In Library → Community bookmarks, Open saved position returns to that exact part (or the opening when saved there). Saving another position in the same opening replaces the earlier bookmark; it does not add another row.
3. Start or restart a branching story. Library → Reading progress links to the latest run for that story. An active run offers Resume reading; a completed run offers View ending.
4. In another browser profile, sign in as member B. Verify A's favorites/bookmarks are absent, B's progress is independent, and Contributions shows only B's own parts.
5. In Contributions, edit an eligible own leaf, preview plain text, and save. A part with any child cannot be edited. Removing an own part after confirmation preserves descendants; unavailable parts/openings show redacted placeholders and only permitted actions.
6. Under My stories, expand View statistics. Compare starts, completions, percentage, and per-ending counts with completed runs. Refresh statistics after another reading session. Zero-data stories show zero counts and a clear explanation.
7. Page each Library section independently and reload its URL. Retrying a failed save/remove repeats the explicit action; authentication recovery never automatically submits it.

Use disposable local content for hide/delete tests. The [personal-area verification record](sf-09-verification.md) includes isolation, restart persistence, lock races, SQL comparisons, and screenshot evidence. No extra migration, seed, dependency, or configuration is required for SF-09.

### Automated checks

```text
npm run lint
npm run format:check
npm test
npm run test:integration
npm run build
```

Integration checks require both database URLs, with different database names and a test name ending `_test`. They fail instead of skipping if configuration is missing/unsafe. Each suite creates a random issue-prefixed schema (such as `sf01_...` or `sf10_...`) inside the test database, applies migrations from empty state, tests seeds/constraints/transactions/API behavior, and removes only that generated schema afterward. Existing public-schema data is untouched. Never point this configuration at a real user database.

Unit/API checks use Node's built-in test runner and Supertest; no global test framework or browser binary is required. CI runs clean install/lint/format/unit/build on Windows and Linux and PostgreSQL 18 integration tests on Linux. Browser acceptance remains a separate documented check.

## Production build check

`npm run build` writes `frontend/dist`. Set `NODE_ENV=production` and `PUBLIC_ORIGIN` to the actual HTTPS origin, then run `npm start`. Express serves the SPA and API from one origin and binds 0.0.0.0 by default. For a local smoke test behind no TLS proxy, the listener still uses HTTP; the production origin setting represents the future trusted external HTTPS URL. Unknown `/api/...` routes stay JSON errors; browser deep links return the built index. Missing static assets return 404.

Server startup deliberately fails when the build or required configuration is missing. SIGINT/SIGTERM close the HTTP listener and database pool. No live deployment is provided by SF-01; provider setup and public security verification belong to SF-11.

## Demo fixtures

- One admin, member A, and member B.
- Five published branching stories with 5 to 13 endings each, and a separate editable draft.
- Five published community openings; one contains a sibling branch, two authors, and an ending.
- Seed summary lists stable record IDs/names and account emails, without passwords.

The seed can run repeatedly without duplicating accounts/content. It must not erase user-created work. Any reset command is separate, clearly labeled, and limited to a disposable local/test database.

## Fifteen-minute demonstration

Replace the letters with names. Everybody speaks once and answers questions about their own part.

| Minutes | Speaker | What to show                                                                                                        |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| 0–1     | A       | The problem and the home page: read a branching story, or write one together                                        |
| 1–4     | A       | The reader: enter "The Bell at Dusk", three choices, one playable moment, the fate map, switch the language         |
| 4–7     | B       | My stories: a prepared draft with one deliberate mistake; preview, validate, correct, publish; show the photo cover |
| 7–8     | B       | A second member reads that story to an ending; the author's statistics change                                       |
| 8–10    | C       | Write together: a member adds a part, another member continues it, and the first part locks                         |
| 10–11   | C       | Administrator: hide the part with a reason, then show it again; a member is refused at `/admin`                     |
| 11–13   | D       | Architecture, database, one transaction explained, tests                                                            |
| 13–15   | All     | Questions                                                                                                           |

Before the demonstration:

- Open the public address ten minutes early. The free server sleeps, and its first answer is slow.
- Sign in the three accounts in three browser profiles, and prepare the draft with chapters of at least 80 characters.
- Turn the choice timer off ("Timer: on" in the reader), so that nobody has to hurry while speaking. Test the sound of the room.
- Keep a screen recording as a fallback, and say so if you use it. Never show passwords.

## Deployment requirements (SF-11)

Serve the built frontend and `/api/v1` from one HTTPS origin using Express; route API 404s to JSON before the SPA fallback. Use a managed PostgreSQL 18 database and persistent server-side session storage. Verify that a provider offers version 18 before choosing it; do not silently downgrade the project standard. If a platform serves assets separately, keep `/api/v1` behind the same public origin with a documented reverse proxy and verify cookies. Choose the actual provider during SF-11 after checking availability and limits; no paid plan is required by the specification.

Document root/build/start commands, Node version, environment variable names, TLS/database settings, migration and explicit seed procedure, trust-proxy configuration, deep-link fallback, public app/API URLs, and any host sleep/cold-start limits. Never expose secrets or bake them into frontend environment variables.

## Render deployment (SF-11)

The repository includes `render.yaml`, a Render Blueprint that creates one free Node web service and one free PostgreSQL 18 database.

1. In Render, choose **New > Blueprint**, connect the public repository, and select the release branch.
2. Enter values for `DEMO_ADMIN_PASSWORD` and `DEMO_MEMBER_PASSWORD` when prompted (8 to 72 bytes). `SESSION_SECRET` is generated by Render.
3. Render runs `npm ci --include=dev && npm run build`. Each start applies migrations, runs the idempotent demo seed with `--allow-production`, and starts Express with `NODE_ENV=production`.
4. `PUBLIC_ORIGIN` defaults to Render's `RENDER_EXTERNAL_URL`; `TRUST_PROXY=1` because Render places exactly one proxy in front of the service.
5. Verify `/api/v1/health`, a direct refresh of `/community/<id>`, sign-in, a branching ending, and a published continuation on the public URL.

Limits: the free web service sleeps after about 15 minutes without traffic and the first request after that takes longer; the free database expires 30 days after creation.

## Final evidence

A teammate follows this guide from a clean checkout and empty database without undocumented manual changes. Record their tested commit, commands, outcomes, and unresolved limits. Deployment is not complete merely because a build succeeds: verify authentication, CSRF, direct-route refresh, both reading modes, persistence across restart, and unauthorized rejection in a real browser. SF-12 owns cross-screen design polish before final SF-10 acceptance. Academic PDFs, presentation rehearsal, and packaging are tracked separately in the [submission checklist](submission-checklist.md).
