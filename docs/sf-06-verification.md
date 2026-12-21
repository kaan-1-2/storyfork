# SF-06 — Official Community Stories and Moderation

## Implementation

### Backend

- Public opening catalogue: `GET /community-stories` (case-insensitive literal title search, genre filter, `newest`/`title` order, pagination) and `GET /community-stories/:id` with `openingBody`. Only published, non-hidden openings are public; `partCount` counts available parts only.
- Admin opening management under `/admin/community-stories`: list, detail, create, update, publish, and delete, with complete validation, private drafts, one-way publication, and logical deletion.
- Opening body lock: the body can change only before the first contribution. Edits lock the opening row, so a body edit racing the first contribution waits and then returns 409 `OPENING_LOCKED`.
- Moderation: `GET /admin/moderation` and `PATCH /admin/moderation/:resourceType/:id` for `story`, `community-story`, and `community-part`, with a required 5–500 character reason, moderator attribution, and published/non-deleted checks. Author-deleted content is never listed or restored.
- Shared availability rules and lock helpers for SF-07–SF-09 in `backend/src/repositories/community-availability.js`.

### Frontend

- `/admin` with Openings and Moderation tabs (arrow-key navigation, selected tab kept in the URL).
- Openings tab: opening cards with status filter, pagination, and publish/delete confirmations.
- `/admin/openings/new` and `/admin/openings/:openingId`: editor with field validation, an unsaved-changes guard, publishing blocked while changes are unsaved, and a read-only body once members have contributed. If a member contributes while the admin is editing, the refused opening text moves to a separate read-only box with Copy and Discard buttons; later saves never erase it, and it disappears only when the admin discards it.
- Moderation tab: content type, visibility filter, title search, the opening of each continuation, and a hide dialog with a required reason, character counter, and focus return.
- Uses the shared API client, `ProtectedRoute admin`, and the shared UI components without modifying them.

Existing files changed: `backend/src/app.js` (two lines registering the routes), `frontend/src/app.jsx` (the `/admin` route and the editor route), and `docs/api-contract.md` (one sentence documenting `communityStory`). Everything else is in new files.

## API notes

These details are not spelled out in the contract; the implementation and tests follow them.

- A management summary is `{id,title,description,genre,coverKey,status,publishedAt,hiddenAt,moderationReason,createdAt,updatedAt,author:{id,displayName},partCount,hasContributions}`, newest `updatedAt` first with an ID tie-breaker. Deleted openings are excluded. The detail adds `openingBody`; POST and PATCH return the detail.
- `partCount` counts available parts only. `hasContributions` counts every part, including hidden and deleted ones, because any contribution locks the opening body.
- Resending an unchanged `openingBody` is not an edit and is accepted after the lock; a changed body returns 409 `OPENING_LOCKED`. The editor sends only changed fields.
- `status:"published"` on a published opening changes nothing. Repeating DELETE returns 204; an unknown ID returns 404.
- Moderation rows have `status` `published` or `hidden`. Stories and openings are ordered by newest `publishedAt`, parts by newest `createdAt`, each with an ID tie-breaker. Parts are listed only while their opening is published.
- Hiding again keeps the first `hiddenAt` but updates the reason and moderator. Unhiding visible content changes nothing. Unhiding records the acting admin in `moderated_by`. A `reason` with `hidden:false` returns 400. Reasons are trimmed and counted in Unicode code points.
- Every hide and unhide records the acting admin in `moderated_by` and the time of the action in `updated_at`, so the last moderation action stays known after `hidden_at` is cleared. Unhiding content that is already visible is not an action and changes nothing.
- Drafts, deleted content, and parts of deleted openings return 404 from the moderation PATCH.
- `community-part` moderation rows include `communityStory:{id,title}` (documented in `docs/api-contract.md`).

## Handoff to SF-07, SF-08, and SF-09

`backend/src/repositories/community-availability.js` provides:

- `availableOpening(alias)` and `availablePart(alias)`: SQL conditions for publicly available openings and readable parts.
- `partPublicStatus(alias)`: the public part status for placeholder serialization (`deleted` wins over `hidden`).
- `lockOpening(client, id)` and `lockPart(client, id)`: the lock convention. Lock the opening row first, then the part. Opening body edits, moderation, and first-part creation must use the same opening lock.

## Verification

### Environment

Windows 11, Node.js 24.24.0, npm 11.21.3, and PostgreSQL 18.7 (`SHOW server_version`). Branch `feature/sf-06-official-stories-admin`; tested code commit `fe3e93e`. Manual checks used the local development site with the repeatable demo seed.

### Automated checks

| Check                                                                   | Result       |
| ----------------------------------------------------------------------- | ------------ |
| Lint                                                                    | Passed       |
| Format check                                                            | Passed       |
| Unit tests                                                              | 32/32 passed |
| Integration tests (all suites)                                          | 74/74 passed |
| SF-06 integration suites (`community`, `community-admin`, `moderation`) | 29/29 passed |
| Production build                                                        | Passed       |

The SF-06 integration suites cover:

- Public catalogue: draft, deleted, and hidden openings never public; literal case-insensitive search; genre filter; title order; pagination; malformed queries rejected; hidden parts excluded from `partCount`.
- Admin management: anonymous 401, member 403, body role spoofing rejected, CSRF token and trusted Origin required, field validation and unknown fields rejected, drafts private, one-way publication, body lock before and after the first contribution, a body edit racing the first contribution, repeatable logical deletion, hidden openings in the management list.
- Moderation: admin-only access and CSRF, query validation, hide and unhide for all three resource types, reason validation and trimming, audit fields (`hidden_at`, `moderation_reason`, `moderated_by`, and `updated_at` advancing on every hide and unhide but not on a no-op unhide), drafts and deleted or unknown targets return 404, parts of a deleted opening not listed, author-deleted parts never restored, descendants unaffected, `communityStory` on part rows only.

The race test was run three times in a row without failures.

The unit suite `opening-editor-state` covers the editor's save rules: a refused opening text moves to its own copy, a later save sends only the other changed fields and never erases it, and only an explicit discard clears it.

### Changes after review

Kaan's review of PR #18 asked for two fixes, both covered by regression checks above:

1. The opening editor erased the admin's refused text on the next save after a 409 `OPENING_LOCKED`. The text is now kept apart until the admin discards it (`frontend/src/features/admin/opening-editor-state.js`).
2. Unhiding cleared `hidden_at` without recording when it happened. Hiding and unhiding now update `updated_at`.

### Manual verification

Performed in Chrome on the local development site.

1. Signed out, `/admin` redirects to `/login?returnTo=%2Fadmin`: Passed
2. Member signs in: "This area is for administrators." and no Admin link in the navigation: Passed
3. `GET /api/v1/admin/community-stories` as a member returns 403 `FORBIDDEN`, signed out returns 401 `AUTH_REQUIRED`: Passed
4. Admin sees both opening cards; the Drafts filter shows "No drafts": Passed
5. Saving an empty new opening shows errors under all four required fields: Passed
6. A draft titled `<b>Test</b> Opening` is saved and the title is shown as plain text: Passed
7. The draft is absent from the public catalogue (`total: 2`): Passed
8. Unsaved changes: warning shown, publishing blocked, leaving asks to discard, saving works: Passed
9. Publishing makes the opening appear in the public catalogue (`total: 3`): Passed
10. An opening with contributions shows the locked notice and a read-only body: Passed
11. Hiding a continuation requires a 5–500 character reason; the row shows Hidden and the reason: Passed
12. While hidden, the opening's public `partCount` drops from 4 to 3; after unhiding it returns to 4: Passed
13. A hidden branching story disappears from Branching stories and returns after unhiding: Passed
14. A hidden opening disappears from the public catalogue, stays visible to the admin with Published and Hidden badges, and returns after unhiding: Passed
15. Deleting the published test opening removes it everywhere and restores the seeded state: Passed
16. Phone-size layout (Chrome device mode and 375 px): no horizontal scrolling on the tabs, editor, and hide dialog: Passed
17. Keyboard only: tabs move with arrow keys, the hide dialog opens with the cursor in the reason box, Escape closes it, and focus returns to the Hide button: Passed

Manual testing found two small interface issues, both fixed in `fe3e93e`: the disabled Publish button showed a loading cursor while it was blocked by unsaved changes, and the locked opening text had the same white background as editable fields.

### Not executed or dependency-bound

- Hidden part placeholders with readable descendants in community reading need the SF-07 path and children endpoints and the SF-08 screens. Rerun part moderation with real SF-07 flows during SF-10.
- Excluding hidden or deleted openings from bookmarks, the library, and contributions belongs to SF-09, which should reuse `availableOpening` and `availablePart`.
- Moderation rows do not link to the content yet because the community reading pages arrive with SF-08.
- The CI run is recorded in the pull request.

## Notes for other issues

- SF-12: the global `button:disabled { cursor: wait; }` rule in `frontend/src/styles.css` shows a loading cursor on every disabled button, including buttons disabled for reasons other than loading. SF-06 overrides it only on the Publish button with `disabled:cursor-not-allowed`; the site-wide rule is left for SF-12 to decide.
- SF-07: use the opening lock convention above for first-part creation.
