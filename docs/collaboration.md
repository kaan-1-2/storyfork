# Collaboration Guide

## Shared decisions

Use React/Vite/Tailwind, Node/Express, PostgreSQL 18, JavaScript ES modules, and the session model in the API contract. All source identifiers, UI text, repository documentation, issues, and pull requests are written in English. Dependencies are installed from established registries and committed through a single root npm workspace lockfile.

The product scope defines behavior; the API contract defines the frontend/backend boundary; database design defines persistence constraints; the backlog defines ownership and acceptance. Resolve contradictions in these documents before implementing a conflicting behavior. A contract change must include its dependent frontend, backend, tests, and documentation changes in a coordinated pull request.

## Team organization

Use a team of 3–4 members as required by the assignment. Assign one accountable owner and one reviewer to each issue when the team is known. Every member contributes development, testing, documentation, and presentation work. Issue ownership is responsibility for integration, not exclusive permission to touch a directory.

- Complete SF-01 together early: environment, script names, shared error shape, design tokens, and migrations affect everyone.
- After SF-02, branching work (SF-03 to SF-05) and community work (SF-06 to SF-08) can progress independently against the same contract.
- SF-09 integrates both experiences. SF-12 audits shared UI after SF-04 and finishes visual polish once the feature screens are available; SF-10 then performs final integrated acceptance, followed by SF-11 deployment verification.
- Begin deployment investigation and report sources early. Assign an academic submission coordinator and section owners using `docs/submission-checklist.md`; report/presentation/package work is shared team responsibility, not the SF-12 implementation scope.
- Check dependencies before starting. An issue blocked on an unmerged contract must not silently invent a different contract.

## Repository layout and responsibilities

| Path                        | Responsibility                                                                                                   |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `frontend/src/api/`         | One API client; cookies, CSRF, envelope parsing, error normalization                                             |
| `frontend/src/components/`  | Shared buttons, inputs, alerts, dialogs, cards, pagination, loading states                                       |
| `frontend/src/features/`    | Feature hooks/state and cohesive reader/editor/library components                                                |
| `frontend/src/pages/`       | Route-level screen composition                                                                                   |
| `frontend/src/hooks/`       | Reusable cross-feature hooks                                                                                     |
| `backend/src/routes/`       | Route mounting, authentication/authorization, request validation                                                 |
| `backend/src/controllers/`  | Translate HTTP requests into service calls and responses                                                         |
| `backend/src/services/`     | Business rules, transactions, publishing validation, transitions                                                 |
| `backend/src/repositories/` | Parameterized SQL and database result mapping                                                                    |
| `backend/src/middleware/`   | CSRF, access checks, errors, request IDs; sessions and rate limits are set up in `backend/src/authentication.js` |
| `database/migrations/`      | Ordered immutable SQL migrations                                                                                 |
| `database/seeds/`           | Deterministic development/demo fixtures                                                                          |
| `tests/integration/`        | Cross-feature and end-to-end scenarios                                                                           |

Services do not read Express request objects. Controllers do not contain SQL. Frontend components do not duplicate HTTP/session handling. Organize further by domain when useful; preserve these boundaries.

## Branch and pull request workflow

1. Assign the issue and note its dependencies. Sync `main` before creating a branch.
2. Use `feature/sf-03-story-api`, `fix/sf-10-mobile-reader`, or `feature/sf-12-interface-design` style names.
3. Keep changes within the issue's scope. Avoid broad formatting, package churn, and unrelated refactors.
4. Commit meaningful increments. Never commit `.env`, cookies, credentials, `node_modules`, database dumps, or personal conversation transcripts.
5. Open a PR using the template, link the issue, describe resulting behavior, and record actual validation.
6. A teammate reviews functionality, contract compatibility, authorization, and migration effects. Resolve requested changes and rerun affected checks.
7. Merge through a PR. Close the issue only after all acceptance criteria pass; partial PRs say `Refs #...` instead of `Closes #...`.

Do not rewrite another member's branch history or force-push shared branches. Use draft PRs for incomplete work. Treat `main` as the integration branch and keep it reproducible.

## Working with coding assistants

Provide the issue body, repository checkout, and its referenced documents to the assistant. An issue description is an entry point, not a replacement for reading the repository.

- Read applicable repository instructions and inspect current code before editing.
- Confirm prerequisites are merged; use existing shared components, scripts, middleware, and transactions.
- Implement only the assigned issue. Do not close dependencies or substitute fake data for required database behavior.
- Add meaningful tests for business rules, authorization, and concurrency; use manual evidence for visual behavior.
- Record executed commands and outcomes in the PR. Explicitly name checks not executed and explain why.
- The assigned student reviews and understands all generated changes and can explain them in the presentation.

## Database changes

Use PostgreSQL 18.x for development, integration CI, and deployment; follow the version and upgrade policy in `docs/demo-guide.md`. Record the server version in evidence. Do not require a separate PostgreSQL 17 installation or silently choose a managed host with a different major version.

- SF-01 establishes migration naming and creates the baseline schema from database design. Later changes use new migrations; never edit a migration already applied by teammates.
- Use transactions for multi-table mutations. Preserve database constraints in addition to request validation.
- Keep demo seeds repeatable and restricted to development/test by default; production use is an explicit documented command with supplied credentials.
- Destructive test cleanup targets a dedicated test database and checks that it differs from the normal database.
- Do not rely on manual database changes to make the demo work.

## Validation and quality gates

SF-01 implements root scripts: `dev`, `build`, `start`, `lint`, `format:check`, `test`, `db:migrate`, `db:seed:demo`, and `test:integration`. Their exact behavior belongs in the setup guide. CI runs clean install, lint, format check, unit/API tests with PostgreSQL, and the production build. Deployment acceptance uses a real browser, not only a successful build.

Use automated checks for domain rules, ownership, stale/idempotent writes, and database-backed behavior. Check responsive layout, keyboard use, visual errors, and reading flows in the browser. Do not write superficial tests that merely repeat implementation constants.

## Definition of done

- All issue acceptance criteria are satisfied and dependent features still work.
- Backend validation and authorization reject the documented invalid requests.
- UI handles loading, empty, error, retry, signed-out, and narrow-screen states as applicable.
- Relevant tests run successfully; manual steps include expected and actual outcomes.
- API/schema/setup changes are reflected in documentation and migration scripts.
- No secrets, unrelated changes, or unsupported completion claims are present.
- A teammate reviews the PR; the merged result works from documented setup steps.

## Escalation and changes

Report a reproducible blocker on the affected issue with environment, commit, request/actions, expected result, and actual result. The affected issue owner fixes it; the integration owner reruns it. A significant scope change updates the scope, contract, affected issues, and acceptance plan before implementation. Keep meeting chatter and personal work notes outside the project deliverables.
