# Authentication Integration Guide

## Session lifecycle

The browser stores only an HttpOnly `storyfork.sid` cookie. Session state lives in PostgreSQL's `sessions` table, using `connect-pg-simple` with automatic table creation disabled. Apply the existing migrations before starting the API.

GET `/api/v1/auth/session` creates an anonymous session/token when necessary and returns `{data:{user,csrfToken}}`. Registration and login regenerate the session ID and CSRF token. Logout deletes the server row and clears the cookie. Both cookie/store expiry and an absolute seven-day deadline are checked; ordinary activity does not extend the authenticated session. User role and identity are reloaded from `users` on each authenticated request, so role changes do not require a new login.

Session IDs, tokens, passwords, and connection strings must never appear in application logs. Session-store failures use safe 503 responses. Expired rows are pruned periodically outside tests; expired sessions are rejected even before pruning runs.

## Browser client

Use `api` from `frontend/src/api/client.js` for all API requests:

```js
import { api } from './api/client.js';

const session = await api.getSession();
const result = await api.request('/api/v1/stories', {
  method: 'POST',
  body: { title, description, genre, coverKey },
});
```

The client unwraps envelopes, includes credentials, bootstraps a token once for concurrent writes, sends `X-CSRF-Token`, normalizes errors, and accepts empty 204 responses. Tokens and identity cache stay in memory; do not put them in localStorage/sessionStorage. Browser Origin headers are sent by the browser, not forged by application code.

A failed protected request with 401 emits a session-expired event. The provider retains the prior route's component state behind an inert recovery dialog. Signing in with the same account restores access; it never automatically repeats the failed mutation. A changed account ID remounts protected route content. CSRF rejection invalidates the cached token for the next explicit attempt; it does not replay a write. Preserve feature form text in component state when displaying these errors.

Use `useAuth()` inside `AuthProvider` for `user`, `status`, login/register/logout, and safe session refresh. Member and admin use the same login form. `/account` shows read-only account details and can refresh them; it does not edit profiles or roles. The login/register return URL accepts only same-origin relative paths and rejects external, encoded-backslash, and authentication-loop targets.

## API middleware

`createApp` mounts session hydration for `/api/v1`. `/me` requires authentication and `/admin` requires an administrator. All non-auth unsafe methods require authentication and CSRF. Auth login/register/logout have their own CSRF handling because anonymous users must be able to sign in.

Read-only private feature routes must still explicitly use `requireAuth`, `requireAdmin`, or `requireOwner`. Do not assume that every GET is private. For example:

```js
import { Router } from 'express';
import { requireOwner } from '../middleware/access.js';

const router = Router();
router.get(
  '/stories/:id/editor',
  requireOwner(async (req) => {
    // Validate IDs first, then use parameterized queries and scope nested IDs together.
    const story = await repository.findById(req.params.id);
    return story ? { ...story, ownerId: story.authorId } : null;
  }),
  controller.editor,
);
```

Anonymous ownership checks return 401 before loading the resource. Missing/foreign private resources return 404. Admin status grants moderation access, not permission to rewrite another author's content. Use `res.locals.resource` after successful ownership checks. Mutating services must also recheck ownership/status inside the same transaction that locks and changes the resource; middleware checks alone cannot prevent a concurrent ownership/status change.

`req.user` contains private ID/displayName/email/role. Public author summaries must explicitly project only ID/displayName. Never serialize the full repository login row or a password hash.

## CSRF, cookies, and trusted proxies

All POST/PATCH/PUT/DELETE requests, including login and registration, require the exact `PUBLIC_ORIGIN` and a matching session CSRF token. Curl/Postman tests must keep cookies, bootstrap through GET session, and send both Origin and `X-CSRF-Token`. Safe methods never mutate domain data.

Cookies use Path=/, HttpOnly, SameSite=Lax, and Secure in production. `TRUST_PROXY` defaults to `false`; allowed alternatives are `loopback` or exactly `1` trusted hop. Use `1` only when the deployment always places the app behind exactly one trusted proxy with no alternate direct client path. The application never enables unrestricted proxy trust. This setting affects HTTPS detection and rate-limit client IPs; SF-11 must verify it against the real host.

## Rate limits

| Endpoint      | Limit                             | Scope                                                        |
| ------------- | --------------------------------- | ------------------------------------------------------------ |
| GET session   | 60 requests per minute            | Client IP                                                    |
| POST login    | 30 failed attempts per 15 minutes | Client IP; successful responses do not consume the allowance |
| POST register | 40 attempts per hour              | Client IP                                                    |

The limits leave room for a classroom that shares one address. Rejected requests return 429 `RATE_LIMITED` and `Retry-After`. Forwarded IPs are ignored unless the explicitly configured proxy is trusted. Development traffic through Vite shares its proxy IP. The default rate-limit store is process-local and resets on restart; multiple production replicas would require a shared rate-limit store. Session persistence itself remains PostgreSQL-backed across process restarts.

## Validation

Registration accepts only displayName/email/password. Email is trimmed/lowercased, display name is trimmed and 3–40 Unicode characters, and passwords are never trimmed or truncated (8–72 UTF-8 bytes, bcrypt cost 12). Duplicate normalized emails are guarded by the database unique constraint and return 409 even under concurrent registration. New accounts are always members; there is no role-changing API. Create demo administrators only with the documented environment-driven seed.
