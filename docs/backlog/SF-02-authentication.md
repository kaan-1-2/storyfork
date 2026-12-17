# SF-02 — Implement Authentication, Access Control, and the Shared API Client

## Outcome

Visitors can register and sign in; members have durable private sessions; every protected mutation uses server authorization and CSRF protection. Frontend features share one reliable API/auth layer.

## Dependencies and required reading

Depends on SF-01. Read `docs/api-contract.md` (authentication, errors, access precedence), `docs/product-scope.md` (roles), `docs/database-design.md`, `docs/ui-specification.md`, and `docs/collaboration.md`. Reuse existing error, DB, catalogue, and environment helpers.

## Implementation tasks

- [ ] Implement GET session, POST register/login/logout exactly as contracted, including anonymous session bootstrap, CSRF on login/registration, session rotation, and seven-day expiry.
- [ ] Store sessions in PostgreSQL. Set HttpOnly, SameSite=Lax, Path=/ and production Secure cookie flags; destroy session on logout. Configure trust proxy deliberately rather than accepting arbitrary client headers.
- [ ] Normalize email, validate display name and password byte limits, hash using bcrypt cost 12, and prevent duplicate email races. Never accept role/passwordHash/userId from registration input.
- [ ] Add reusable require-auth, admin-role, and ownership patterns. Return 401 before resource ownership checks; use 404 for another owner's private resource and 403 for admin-role/CSRF denial.
- [ ] Validate exact trusted Origin and session token on unsafe methods. Add documented auth rate limits, safe credential errors, body limits, and secret-free logging.
- [ ] Build `frontend/src/api` request handling for envelopes, cookies, CSRF, 204 responses, request IDs, and normalized errors. Do not let each feature create a separate fetch/auth implementation.
- [ ] Build auth provider/session bootstrap, protected/member/admin routing, register/login forms, logout navigation, local-only return URL validation, pending/errors, and expired-session recovery.
- [ ] Add meaningful DB-backed session and auth tests and UI checks; update demo/setup documentation with actual behavior and rate-limit values.

## API boundary

Own `/auth/session`, `/auth/register`, `/auth/login`, `/auth/logout` and shared middleware/client. Other issues own domain routes but must use these helpers. Public author objects contain only ID/displayName; private session user contains ID/displayName/email/role.

## Acceptance criteria

- [ ] Registration yields a member session; login survives reload; logout invalidates the prior session cookie; expired sessions cannot authorize requests.
- [ ] Duplicate normalized email returns 409; incorrect login returns generic 401; passwords/hashes/secrets never appear in responses or logs.
- [ ] Login and registration rotate session ID and CSRF token; old tokens fail; production cookies have required flags.
- [ ] Anonymous protected access, member-to-admin access, missing CSRF, and wrong Origin are rejected with contracted status/envelope and zero domain writes.
- [ ] Input cannot elevate a role; only documented provisioning creates admin accounts.
- [ ] UI is usable at 360px and by keyboard, handles initial loading and failures, and rejects external return URLs.
- [ ] Shared client is used by a real authenticated backend request; there are no fake local-only sessions or token storage in localStorage.

## Required validation and handoff

Use anonymous, member A/B, and admin sessions against PostgreSQL. Test CSRF bootstrap/rotation, persisted sessions across backend restart, logout, rate limiting, duplicate registration, and invalid input. Record commands/results and demonstrate forms in a browser. Provide concise shared-client/middleware usage examples for the next issue owners, without live credentials.
