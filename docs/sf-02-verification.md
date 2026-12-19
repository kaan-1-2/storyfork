# SF-02 Verification

## Environment and scope

Local checks use Windows, Node.js 24.15.0, npm 11.12.1, and an isolated PostgreSQL 18.6 instance. PostgreSQL 18.x is now the shared development/CI/deployment standard; CI is configured for clean Windows/Linux workspace installs and `postgres:18` integration checks on Linux. The initial [CI run 50008459898](https://github.com/kaan-1-2/storyfork/actions/runs/50008459898) passed on the former PostgreSQL 17 target; it is historical evidence, not a PostgreSQL 18 CI result. Record the new run's actual conclusion in the PR. The feature branch is based on SF-01; its PR remains dependent on the foundation PR until that review is merged.

## Automated checks

The Node unit/API suite covers request envelopes, concurrent CSRF bootstrap, token replacement, 401/403 handling without automatic write replay, logout 204 handling, safe redirect targets, configuration/proxy validation, safe HTTP errors, and password hashing.

PostgreSQL integration checks cover:

- Normalized registration and a salted, non-trimmed password; unknown privilege fields rejected with no user writes.
- Generic credential errors, duplicate normalized-email races, session-ID/token rotation, and invalid old-cookie/token rejection.
- Missing/malformed CSRF, untrusted/missing Origin, and 401-before-CSRF behavior for protected writes.
- Member/admin isolation, owner-only resources, current database role lookup, absolute/store expiry, non-sliding sessions, and logout destruction.
- IP-based authentication limits, Retry-After, spoofed forwarding headers, production Secure cookies, and explicit trusted proxy behavior.
- An actual child backend process stopped and restarted with the same PostgreSQL store; the authenticated session survives.
- The existing SF-01 migration, seed, foreign-key, rollback, and health checks remain in the integration suite.

The private probe routes used by integration tests are supplied only by the test harness. They are not production endpoints or stand-ins for unimplemented story features. Production-cookie tests use a temporary static fixture and do not depend on a pre-existing frontend build.

Final command totals and CI outcomes are recorded in the pull request after execution. No unexecuted CI or live-host check is declared passed here.

## Executed browser checks

Chromium checks against the local development server verified registration, automatic member sign-in, reload persistence, logout, protected-route return to login, wrong-password feedback with preserved email, password visibility, and member rejection from the admin route. A controlled temporary administrator fixture used the same sign-in form and received admin navigation.

Expiring only the temporary account's server session verified same-account recovery, password autofocus, keyboard focus containment, return to the account screen, and focus recovery to main when a connected trigger is unavailable. The existing account component state remained mounted behind the dialog. The client unit suite separately verifies that failed writes are not automatically replayed.

At a measured 361 CSS px viewport (338 px content area with scrollbar), the login/account layouts had no horizontal overflow. Labels, field errors, focusable status messages, and the Show/Hide control were checked. The temporary viewport override was reset. Temporary browser fixtures do not form part of the demo catalogue.

## Remaining limits

Library/editor/admin content screens remain explicit placeholders for their owning issues. No profile editing, role-changing endpoint, password reset, email verification, or live deployment is included. Rate-limit counters are process-local; multi-replica deployment needs a shared limiter store. Live HTTPS/proxy validation belongs to SF-11, and complete cross-feature responsive acceptance belongs to SF-10.
