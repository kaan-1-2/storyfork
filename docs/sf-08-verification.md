# SF-08 Community Reading and Writing

## Scope and environment

Implemented from main `6dcace4`, including merged SF-04, SF-06, and SF-07. The change adds public discovery/opening/part routes and authenticated contribution forms using the shared API client, sessions, catalogue, cards, forms, dialogs, pagination, and design tokens. No database migration, new dependency, API contract change, or backend authorization change is required.

Executed locally on Windows with Node.js 24.15.0, npm 11.12.1, PostgreSQL server 18.6, and a Chromium in-app browser. The development frontend/API used loopback ports 5173/3000. Integration tests used a separate test database and isolated generated schemas. Browser checks used temporary local accounts/openings, including 14 initial alternatives, a hidden ancestor, and a depth-19 path. Credentials are not part of the evidence.

## Reproduction

Follow [the setup guide](demo-guide.md) through migrations, demo seeding, and `npm run dev`. No extra SF-08 setup is needed. Its community walkthrough uses the two seeded members and an official opening, and can be repeated in separate browser profiles without sharing cookies. Use disposable local content for removal/moderation checks.

The UI always reads/writes the real API. A path request fetches bounded ancestry; the alternatives endpoint fetches 12 direct children per page. It never downloads an entire community tree.

## Executed browser checks

| Scenario and actions                                                                                                                           | Expected and observed result                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visit `/community` signed out; search a nonexistent title and clear filters                                                                    | Loading is visible; zero results show a specific no-match state; clearing returns real opening cards.                                                                                                                                                                                                                                                   |
| Combine title search, Adventure, and title order; reload                                                                                       | `q`, `genre`, and `sort` remain in the URL and restore the selected controls/results.                                                                                                                                                                                                                                                                   |
| Read an opening signed out and choose Sign in to write a continuation                                                                          | Reading is public; login returns to the same local opening/part route.                                                                                                                                                                                                                                                                                  |
| Member A writes from an opening; B signs in separately, continues A, and creates an alternative first part                                     | Successful creates navigate to their new part URLs. Direct reload reconstructs the opening and authors in order; B's alternative has a null parent rather than being attached to A. Database rows matched the displayed authors, parent IDs, depths, and edited title. Independent cookie-jar sessions also execute this scenario in integration tests. |
| Submit an empty form, enter valid text, and preview literal HTML/script text                                                                   | Required title/body feedback appears and focuses the first invalid field. Markup is displayed as text in preview and the published reader; no script runs.                                                                                                                                                                                              |
| Keep a draft open while paging 14 alternatives; then choose another child                                                                      | Paging retains the text and selected parent. Changing parent opens a discard decision; Keep writing preserves the draft.                                                                                                                                                                                                                                |
| Stop only the API while a completed create form is open, submit, restart it, and explicitly retry                                              | Failure stays on the form with unchanged copyable text and a retry action. Retry publishes one part. A separate real-HTTP integration test drops the reply after the database commit and verifies one part/request record after retry.                                                                                                                  |
| Expire the writer's local server session, submit, and sign back in as the same member                                                          | Shared recovery appears; the draft survives and no automatic write occurs. Explicit retry publishes the original attempt.                                                                                                                                                                                                                               |
| Edit a leaf successfully; open another edit, add a child from the second member, and save the stale edit                                       | First edit persists. The race returns 409, refreshes permissions, removes Save, and keeps the unsaved revision read-only for copying.                                                                                                                                                                                                                   |
| Remove member A's parent while viewing member B's descendant                                                                                   | Confirmation precedes removal. The parent becomes Removed continuation; its text is absent and B's continuation remains readable.                                                                                                                                                                                                                       |
| Read a child below a hidden ancestor                                                                                                           | A neutral Hidden continuation replaces the ancestor's title/body; the descendant and authors remain readable.                                                                                                                                                                                                                                           |
| Create below depth 19 and inspect the resulting path                                                                                           | Part 20 starts with a checked, disabled ending toggle. It publishes as an ending and offers no continue-writing action. Earlier positions remain navigable.                                                                                                                                                                                             |
| Hide an entire opening while its continuation form contains unsaved text; submit                                                               | 404 becomes Story or path unavailable. Previous reading content disappears; the writer's unsaved text remains copyable and cannot be submitted there.                                                                                                                                                                                                   |
| Keyboard Enter/Tab/Escape through mobile menu, form fields, and discard dialogs                                                                | Menu and dialog actions work without pointer input. Escape cancels discarding and restores the trigger; closing the form returns focus to reading content.                                                                                                                                                                                              |
| Phone approximately 360 CSS px (359 measured), tablet 768, desktop 1440; 120-character unbroken title and 3000-character unbroken preview body | Reading/forms stack and wrap without horizontal overflow. Mobile menu opens using Enter; Tab advances from title to body. Viewport overrides were reset after checking.                                                                                                                                                                                 |

No application error logs were observed at the end of the browser run. Expected failed HTTP requests were intentionally exercised as described above.

## Automated checks

| Command                    | Outcome                                                |
| -------------------------- | ------------------------------------------------------ |
| `npm run lint`             | Passed                                                 |
| `npm run format:check`     | Passed                                                 |
| `npm test`                 | 38 passed                                              |
| `npm run test:integration` | 108 passed on PostgreSQL 18.6                          |
| `npm run build`            | Passed; Vite retains a nonblocking bundle-size warning |

`tests/unit/community-state.test.js` covers immutable retry snapshots, definitive rejection versus uncertain/auth failures, trimmed Unicode limits, ending depth, URL filters, and bookmark descriptors. `tests/integration/community-client.test.js` exercises the actual frontend adapters against Express/PostgreSQL with independent sessions: chain/sibling writes, a lost post-commit response, parent-specific pagination, edit lock/redaction, anonymous write rejection, and whole-root unavailability. Existing backend suites provide the complete ownership, CSRF, concurrency, and depth-rule matrix.

## Screenshot evidence

These captures use disposable local demonstration stories; they are not additional seed fixtures.

![Desktop community discovery](evidence/sf-08/community-desktop.jpg)

![Phone community opening](evidence/sf-08/community-phone.jpg)

![Phone continuation form](evidence/sf-08/community-phone-form.jpg)

## SF-09 integration handoff

`CommunityReadingPage({ renderBookmarkAction })` calls the optional renderer with `{ communityStoryId, partId, available, path }`. The opening uses `partId: null`; a selected part supplies its own ID. Editing an ancestor or paging alternatives does not change that target. Hidden/deleted selected parts set `available: false`; unavailable roots render no action.

SF-09 should supply a shared authenticated bookmark action through this slot, use its contracted persistence API, and implement the corresponding Library/Contributions routes. Do not treat this descriptor as stored state. `communityPath()` is the shared builder for opening/part links. `communityApi` exposes list/get/create/update/delete operations through the existing cookie/CSRF client; deletion handles 204 responses.

`useUnsavedChanges` has an optional third argument `{ ignoreSearch: true }` for community alternative pagination. Its default behavior for the branching editor is unchanged.

## Remaining limits

- Browser checks used Chromium emulated widths, not physical phones/tablets, Safari, Firefox, or a screen reader. SF-10/SF-12 still own full integrated accessibility and visual acceptance.
- Drafts survive in-page failures and same-account session recovery. They are not saved across intentional reload, tab closure, or browser restart; the browser warns before unloading dirty forms. Copy draft provides an explicit recovery option.
- Bookmark/library persistence belongs to SF-09 and is not implemented or claimed here.
- No live deployment or HTTPS production-cookie verification was performed for SF-08; these remain SF-11.
- The existing local workspace-install restriction remains documented in SF-01 verification. No dependency versions or lockfiles changed here; a new clean install is not claimed by this run.
