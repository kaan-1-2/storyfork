# SF-01 Verification

## Scope

Foundation acceptance covers the workspace shell, GET health/catalogue, database schema, migrations, seeds, tooling, and production routing. Authentication, story endpoints, complete reading/writing flows, live hosting, and full-project acceptance are not implemented or claimed here.

## Local environment

- Windows; Node.js 24.15.0; npm 11.12.1.
- Isolated PostgreSQL 18.6 instance on loopback, separate development/test databases. PostgreSQL 18.x is the project standard for local development, integration CI, and deployment.
- Exact dependencies are pinned in the three manifests and root lockfile.

## Executed checks

| Check                                                                 | Result                                                                                                                |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Fresh development database migration and demo seed                    | Passed                                                                                                                |
| Repeated migrations and seeds                                         | Passed in PostgreSQL integration checks; no duplicate fixtures, password replacement, or removal of unrelated content |
| Cross-story choice/start and cross-opening parent/bookmark references | Rejected by PostgreSQL foreign keys                                                                                   |
| Depth/ending, uniqueness, request-key constraints                     | Passed database checks                                                                                                |
| Failed transaction and failed migration                               | Rolled back without partial records                                                                                   |
| Altered applied migration                                             | Rejected by checksum validation                                                                                       |
| Health database failure                                               | Safe 503 JSON; healthy PostgreSQL returns 200                                                                         |
| API JSON 404, malformed JSON, 64 KiB body limit                       | Passed API checks                                                                                                     |
| Production home/deep links, cover assets, API JSON 404                | Passed against the actual built server using npm start                                                                |
| npm test                                                              | 15 passed                                                                                                             |
| npm run test:integration                                              | 9 passed on PostgreSQL 18.6                                                                                           |
| npm run lint, npm run format:check, npm run build                     | Passed locally                                                                                                        |

## Browser checks

Executed in a Chromium in-app browser against the development server:

- Home, connection screen, real health/catalogue data, three loaded cover assets, and Check again action.
- Connection route refresh, explicit coming-soon story route, and not-found screen.
- Keyboard Tab reaches Skip to content; Enter moves focus to main.
- Narrow layout measured at 361 CSS px (338 px content area with scrollbar), and default desktop layout at 1162 CSS px; no horizontal content overflow observed.
- No browser error logs during these checks. The temporary viewport override was reset.

These checks cover foundation screens only. They do not replace SF-10's complete responsive and accessibility acceptance.

## Installation and CI limits

The restricted local Windows runner rejects workspace symlink creation. Local dependency execution therefore used npm ci --workspaces=false for root tooling and per-workspace installs without additional lockfiles. Standard npm ci validation is configured in Windows and Linux CI jobs; the local workaround is not evidence of an ordinary workspace install.

The initial [CI run 49982818256](https://github.com/kaan-1-2/storyfork/actions/runs/49982818256) passed standard clean installs and foundation checks on Windows/Linux, with 9 integration tests on the former PostgreSQL 17 target. That historical result is not PostgreSQL 18 CI evidence. The workflow now uses `postgres:18`; its new run must complete successfully before that target is marked verified in CI. The local 18.6 checks above were executed independently. No authentication, authorization, live deployment, or full storytelling acceptance is implied by the foundation results.
