# Setup and Demo Guide

## Current state

The repository contains the agreed specification and initial folders. Application setup, migrations, and npm scripts are implementation deliverables of SF-01. The following sequence is a **required setup interface**, not evidence that the commands already exist or have passed. SF-01 must replace this paragraph with verified setup instructions and record exact versions and outcomes.

## Required environment

- Node.js 24 and its bundled npm.
- PostgreSQL 17 with separate development and test databases.
- Git and a modern browser.
- An untracked root `.env` copied from `.env.example`, with a real local database URL, a random session secret, and explicit demo account passwords.

Use one root npm workspace with `frontend` and `backend`. The target workflow is:

```text
npm ci
npm run db:migrate
npm run db:seed:demo
npm run dev
```

SF-01 must document the first-install `npm install` used to generate the committed lockfile, PostgreSQL creation steps for Windows and a container alternative, the frontend/backend ports, `.env` loading, and the exact seeded usernames. Passwords come from environment variables; do not write live credentials into repository documentation.

Required validation commands are `npm run lint`, `npm run format:check`, `npm test`, `npm run test:integration`, and `npm run build`. `npm start` must run the production server and built SPA. Integration checks use `TEST_DATABASE_URL`, which must be distinct from DATABASE_URL; fail safely if it is missing or the same database. Document database preparation and browser-test installation instead of relying on undeclared global tools.

## Demo fixtures

- One admin, member A, and member B.
- A published branching story with two endings and a separate editable draft.
- Two published community openings; one contains a sibling branch, two authors, and an ending.
- Seed summary lists stable record IDs/names and account emails, without passwords.

The seed can run repeatedly without duplicating accounts/content. It must not erase user-created work. Any reset command is separate, clearly labeled, and limited to a disposable local/test database.

## Demonstration sequence

1. Open the home page and explain the two experiences.
2. As member A, create/edit a short branching draft, add choices and endings, show an invalid publication message, correct it, then publish.
3. As member B in a separate browser session, discover the story, start reading, choose a path, reload to show saved progress, reach an ending, and restart for another outcome.
4. As member A, show author statistics matching the completed runs.
5. Read an official community opening; as member A add a continuation.
6. As member B, continue A's part, then return to the opening and add an alternative branch. Reload and show both contributions and author attribution.
7. Demonstrate a locked parent edit, an ending, and a deleted/hidden placeholder with readable descendants using prepared fixtures.
8. Save a branching favorite and community bookmark; reopen them in the library. Show another account has separate personal data.
9. As admin, create/manage an opening and hide/unhide a demonstration contribution. Show an ordinary member cannot access admin actions.
10. Repeat the core reading/contribution actions on the deployed URL and show one narrow-screen layout.

Use two browser profiles/incognito contexts so switching accounts does not accidentally reuse the same session. Never publish demo passwords in screenshots or presentation files.

## Deployment requirements (SF-11)

Serve the built frontend and `/api/v1` from one HTTPS origin using Express; route API 404s to JSON before the SPA fallback. Use a managed PostgreSQL database and persistent server-side session storage. If a platform serves assets separately, keep `/api/v1` behind the same public origin with a documented reverse proxy and verify cookies. Choose the actual provider during SF-11 after checking availability and limits; no paid plan is required by the specification.

Document root/build/start commands, Node version, environment variable names, TLS/database settings, migration and explicit seed procedure, trust-proxy configuration, deep-link fallback, public app/API URLs, and any host sleep/cold-start limits. Never expose secrets or bake them into frontend environment variables.

## Final evidence

A teammate follows this guide from a clean checkout and empty database without undocumented manual changes. Record their tested commit, commands, outcomes, and unresolved limits. Deployment is not complete merely because a build succeeds: verify authentication, CSRF, direct-route refresh, both reading modes, persistence across restart, and unauthorized rejection in a real browser.
