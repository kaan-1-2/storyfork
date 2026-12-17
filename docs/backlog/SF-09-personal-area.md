# SF-09 — Complete the Library, Contributions, and Author Dashboard

## Outcome

A member privately saves favorite stories and community positions, resumes reading, manages their contributions, and reviews their own branching-story outcomes.

## Dependencies and required reading

Depends on SF-05/SF-07/SF-08 and their shared UI/API foundation. Read personal data/statistics in `docs/api-contract.md`, personal-area rules in `docs/product-scope.md`, database constraints, and library/contribution/dashboard routes in `docs/ui-specification.md`.

## Implementation tasks

- [ ] Implement idempotent favorite PUT/DELETE, bookmark PUT/DELETE, `/me/library` favorites/bookmarks sections, and `/me/contributions`. Reuse progress section from SF-05 and Part redaction from SF-07.
- [ ] Validate published/available branching favorites and same-opening bookmark references. Null partId bookmarks the opening. Never accept another user's ID as owner.
- [ ] Build `/library` tabs with independent pagination, clear cards and links to resume/latest playthrough or saved community position; refresh after mutations.
- [ ] Add persistent favorite actions to story details and save-position actions to community opening/part screens. Distinguish saved state from pending or failed operations.
- [ ] Build `/contributions` with story/path context, own status, allowed edit/delete actions, and unavailable placeholders without leaking hidden opening/part text.
- [ ] Add own-story dashboard statistics (starts/completions/rate/ending counts) from SF-05 API, including zero-data and error states. Provide an accessible text/table representation for any chart.
- [ ] Handle whole-story deletion/moderation, deleted bookmarked parts, expired sessions, stale content, and another account's empty/private library.
- [ ] Add DB-backed API and browser verification for isolation, repeated saves/removes, pagination, redaction, and persistence after reload/restart.

## Boundaries

Favorites concern branching stories; bookmarks concern community stories. Do not invent a combined polymorphic favorite system or collect reader identities for the author dashboard. Reuse current contracts and domain endpoints; no account settings/social network features are required.

## Acceptance criteria

- [ ] Favorite and bookmark add/remove survive reload and backend restart; repeated PUT/DELETE does not duplicate or error unnecessarily.
- [ ] Bookmarks cannot reference another opening's part; saving inaccessible content fails without writing a row.
- [ ] Library sections return only the signed-in user's data with stable pagination and correct latest progress.
- [ ] Resume opens the correct run/path; a now-unavailable part is a readable placeholder and a hidden/deleted whole story is excluded.
- [ ] Contributions reveal no hidden/deleted text and show only actions allowed by ownership/edit rules.
- [ ] Own dashboard numbers match API/DB; other users cannot access author stats or personal records.
- [ ] Empty/error/loading/mobile/keyboard states work across personal pages and integrated save actions.

## Required validation and handoff

Use member A/B to demonstrate isolation and DB persistence. Compare stats to SQL results after multiple endings/retries, test a foreign bookmark ID, and hide/delete a saved resource. Record actual counts and browser/API outcomes; run relevant tests/build and provide the complete personal-area walkthrough to SF-10.
