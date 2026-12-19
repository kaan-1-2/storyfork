# SF-11 — Deploy the Application and Verify a Reproducible Demo

## Outcome

A teammate can reproduce the application from a clean checkout, and the frontend and backend are publicly reachable with working authentication, database persistence, and both core storytelling flows.

## Dependencies and required reading

Begin feasibility/configuration after SF-01; final acceptance depends on SF-10. Read deployment requirements in `docs/demo-guide.md`, session/Origin settings in `docs/api-contract.md`, and A18 in `docs/acceptance-plan.md`. Recheck actual provider support/limits before selecting it; document any cost and obtain the project owner's approval before a paid resource.

## Implementation tasks

- [ ] Choose a suitable Node host and managed PostgreSQL 18 setup; verify the provider supports the project's major-version standard. Serve the frontend build and API from one HTTPS public origin, or document/verify an equivalent same-origin reverse proxy.
- [ ] Commit provider build/start configuration, pinned runtime, health behavior, API JSON 404 before SPA fallback, and direct nested-route refresh support.
- [ ] Set deployment environment variables through provider secrets: database URL, session secret, production origin, port/runtime settings, and explicit seed credentials. Never commit values or expose them to Vite client builds.
- [ ] Apply migrations and an explicit non-destructive demo seed through documented commands. Confirm PostgreSQL sessions/data survive backend restart; local filesystem cannot be the persistence store.
- [ ] Verify Secure cookie/proxy handling, CSRF/Origin behavior, two-browser sessions, login/logout, published discovery, branching start/choice/resume, community create/continue, and library persistence on the actual public URL.
- [ ] Execute A18 and deployed unauthorized checks. Record provider/runtime/database versions, commit, exact commands, expected/actual outcomes, cold-start or host-sleep limits, and public frontend/API health URLs.
- [ ] Have another teammate reproduce clean setup using only the final guide. Fix missing steps and rerun rather than relying on the original developer's environment.
- [ ] Update README/setup/demo guide with verified commands and URLs. Record release commit/tag and remaining non-blocking limits; do not publish admin passwords.

## Boundaries

This issue owns release configuration and verification, not a rewrite of application features. If provider limits require changing architecture/authentication, coordinate a reviewed contract change and rerun security/integration checks. Do not enable paid plans, expand account access, or invent credentials without authorization.

## Acceptance criteria

- [ ] Public HTTPS frontend and REST backend are reachable; `/api/v1/health` reflects actual DB availability without secret disclosure.
- [ ] Direct reader/editor/community URLs reload correctly; unknown API routes remain JSON errors.
- [ ] Real deployed auth/CSRF and both core read/write flows succeed with persistent data across restart.
- [ ] Anonymous/foreign-user/admin-role negative checks produce documented rejection in the deployed environment.
- [ ] A teammate reproduces clean installation/migration/seed/demo from the guide with no undocumented DB edits.
- [ ] URLs, release commit, tested outcomes, and host limitations are recorded honestly; blockers are resolved before calling deployment complete.

## Required validation and handoff

Attach sanitized deployment logs, browser evidence, test record, and clean-setup reproduction result. Provide the team's submission coordinator with the repository/app/API URLs and final commit for `docs/submission-checklist.md`; keep passwords and session cookies out of screenshots/report. Include the SF-12 visual result accepted by SF-10 in the deployed build and verify representative narrow/desktop layouts. A successful build alone does not satisfy this issue.
