# SF-07 — Community Continuations, Paths, and Concurrency Rules

## Implementation

SF-07 is backend-only. SF-08 builds the community screens on top of these routes.

| Method/path                         | Access     | Result                                                                                     |
| ----------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| GET `/community-stories/:id/parts`  | Public     | Direct children of the opening (no `parentPartId`) or of one part, oldest first, paginated |
| GET `/community-parts/:id/path`     | Public     | `{story, parts, currentPartId}` from the first part down to the requested part             |
| POST `/community-stories/:id/parts` | Signed in  | 201 Part; exact retries return the first result                                            |
| PATCH `/community-parts/:id`        | Part owner | Part; only while the part is readable and has never had a child                            |
| DELETE `/community-parts/:id`       | Part owner | 204 logical delete; descendants stay; repeating it is safe                                 |

- Every write locks the opening row first, then the parent or target part. Opening edits (SF-06), moderation (SF-06), part creation, editing, and deletion all use this order, so they never deadlock and each rule is checked against the latest committed state.
- Part creation uses the shared `idempotency_requests` table with the same protocol as the SF-05 playthrough routes. The success is stored in the same transaction as the new part, so a failed attempt leaves nothing behind.
- Hidden and deleted parts are serialized as placeholders: `title` and `body` are `null`, while position, depth, author, and child counts stay. When the whole opening is unavailable (`openingAvailable: false`), every part is serialized the same way. Permission flags are computed for the current session.
- `partColumns` and `toPart` in `backend/src/repositories/community-parts.js` form the reusable Part serializer for SF-09.

New files: four `community-parts.js` layer files (route, controller, service, repository) and three test files. Changed SF-06 files: `backend/src/routes/community.js` mounts the SF-07 routes, and `lockPart` in `backend/src/repositories/community-availability.js` also returns the author, depth, and ending flag. No file outside SF-06/SF-07 changed, including `backend/src/app.js`.

## Rules from the documents

| Rule                                                                           | Source                                                                        |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Only signed-in members (and admins) write; parts are published immediately     | `product-scope.md` roles table and community rules                            |
| One parent: the opening (`parentPartId: null`) or a part of the same opening   | `product-scope.md`; `api-contract.md` (`INVALID_PARENT` for a foreign parent) |
| Siblings are allowed; concurrent writers create separate branches              | `product-scope.md`                                                            |
| An ending cannot be continued; at most 20 levels; level 20 must be an ending   | `product-scope.md`; `api-contract.md`; `database-design.md` CHECK             |
| An unavailable (hidden or deleted) part cannot receive children                | `product-scope.md`; `api-contract.md` (404)                                   |
| Only the author edits or deletes a part; admins hide but never rewrite         | `product-scope.md`; SF-06 and SF-07 issue boundaries                          |
| Editing only while no child has ever existed, counting hidden and deleted ones | `product-scope.md`; `api-contract.md` (409 `PART_LOCKED`)                     |
| Deletion is logical, keeps descendants, and is safe to repeat                  | `product-scope.md`; `api-contract.md`                                         |
| Exact retries give one part; a changed payload with the same key conflicts     | `api-contract.md` idempotency section (409 `IDEMPOTENCY_CONFLICT`)            |
| A hidden or deleted opening makes every path unavailable                       | `product-scope.md`; SF-07 acceptance criteria                                 |

## Decisions made in SF-07

The documents leave these points open. Reviewers can object to any of them.

1. **Continuing your own part is allowed.** No document restricts it, and `ui-specification.md` offers "Write another continuation" at any available non-ending part. The other project members have not confirmed this yet. A stricter rule (not directly under your own part, or at most three consecutive parts by the same member in a path) would need an additive change to `api-contract.md` and `ui-specification.md`, a new 400 code, and an update to `canContinue`.
2. **An author may delete an own part that moderation has hidden.** `canDelete` stays `true` for it. Moderation can no longer restore it afterwards (SF-06 rule), and the moderation fields stay as an audit trail.
3. **Someone else's part answers 404 `NOT_FOUND`** for PATCH and DELETE, for members and admins alike, matching the shared `requireOwner` convention.
4. **Children of an unknown parent, or of a parent from another opening, answer 404** on GET. `INVALID_PARENT` (400) is used only when creating under a foreign parent.
5. **Creation requires all five fields.** `parentPartId` must be sent as `null` for the opening. Unknown fields such as `authorId`, `depth`, or `status` return 400. Text is trimmed and counted in Unicode characters; a NUL character is rejected.
6. **A non-ending part at level 20 returns 400 `MAX_DEPTH_REACHED`**, both on creation and when an edit would remove the ending flag.
7. **Any PATCH on a locked part returns 409**, even with unchanged values. PATCH accepts only `title`, `body`, and `isEnding`; a part never moves. Editing an own hidden or deleted part returns 404.
8. **Editing and deleting require an available opening**; otherwise they return 404, the same answer readers get.
9. **A retry replays the stored 201 response**, unless the part has since been hidden or deleted; then it returns 404 and never revives it.

## Permission flags

| Flag          | `true` when                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------- |
| `canEdit`     | The viewer wrote the part, it is readable, its opening is available, and it has never had a child |
| `canDelete`   | The viewer wrote the part, it is not deleted, and its opening is available (hidden is allowed)    |
| `canContinue` | The viewer is signed in, the part is readable, not an ending, below level 20, opening available   |

The write routes check the same rules again; the flags only guide the interface.

## Example responses for SF-08 and SF-09

Real responses from the local API; long bodies are shortened with `…`.

**Create request** `POST /api/v1/community-stories/:id/parts` (with session cookie, `Origin`, and `X-CSRF-Token`). Generate `clientRequestId` once per submit and reuse it for retries:

```json
{
  "parentPartId": "31a442b5-4a16-475f-b0d0-830e0939d063",
  "title": "The admin knocks",
  "body": "The admin knocks. This continuation was written for the SF-07 live check …",
  "isEnding": false,
  "clientRequestId": "3b37b584-d395-4e15-8d9b-e2eb6ff4061a"
}
```

**Normal part, seen by its author** (also the shape of the 201 response):

```json
{
  "id": "eb1294b3-46ac-46cf-bd8c-bcf8c995aef0",
  "communityStoryId": "c6fdc376-a0e5-4728-bcf6-ade934ecab8d",
  "parentPartId": "31a442b5-4a16-475f-b0d0-830e0939d063",
  "title": "The admin knocks",
  "body": "The admin knocks. This continuation was written for the SF-07 live check …",
  "author": { "id": "10000000-0000-4000-8000-000000000001", "displayName": "StoryFork Admin" },
  "isEnding": false,
  "depth": 2,
  "status": "published",
  "createdAt": "2026-12-21T03:57:45.972Z",
  "updatedAt": "2026-12-21T03:57:45.972Z",
  "hasChildren": false,
  "availableChildCount": 0,
  "canEdit": true,
  "canDelete": true,
  "canContinue": true
}
```

**Ending** (signed out, so every flag is `false`):

```json
{
  "id": "60000000-0000-4000-8000-000000000003",
  "parentPartId": "60000000-0000-4000-8000-000000000002",
  "title": "A Station Called Home",
  "body": "I read the tiny station name printed on the ticket aloud. …",
  "author": { "id": "10000000-0000-4000-8000-000000000002", "displayName": "Mira Vale" },
  "isEnding": true,
  "depth": 3,
  "status": "published",
  "hasChildren": false,
  "availableChildCount": 0,
  "canEdit": false,
  "canDelete": false,
  "canContinue": false
}
```

**Locked** (it has a child, so even its author gets `canEdit: false`):

```json
{
  "id": "60000000-0000-4000-8000-000000000001",
  "parentPartId": null,
  "title": "A Name on the Ticket",
  "isEnding": false,
  "depth": 1,
  "status": "published",
  "hasChildren": true,
  "availableChildCount": 1
}
```

**Hidden placeholder** (in a children list):

```json
{
  "id": "6c32b635-4545-4b89-a075-6d3e083371c5",
  "parentPartId": "31a442b5-4a16-475f-b0d0-830e0939d063",
  "title": null,
  "body": null,
  "author": { "id": "10000000-0000-4000-8000-000000000002", "displayName": "Mira Vale" },
  "isEnding": false,
  "depth": 2,
  "status": "hidden",
  "hasChildren": false,
  "availableChildCount": 0,
  "canEdit": false,
  "canDelete": false,
  "canContinue": false
}
```

**Path through a deleted placeholder** `GET /api/v1/community-parts/0f05b2c7-…/path`:

```json
{
  "data": {
    "story": {
      "id": "c6fdc376-a0e5-4728-bcf6-ade934ecab8d",
      "title": "Live Check Opening (temporary)",
      "partCount": 2,
      "openingBody": "At midnight the lighthouse blinked twice, …"
    },
    "parts": [
      {
        "id": "31a442b5-4a16-475f-b0d0-830e0939d063",
        "title": null,
        "body": null,
        "author": { "id": "10000000-0000-4000-8000-000000000002", "displayName": "Mira Vale" },
        "depth": 1,
        "status": "deleted",
        "hasChildren": true,
        "availableChildCount": 2
      },
      {
        "id": "0f05b2c7-fd92-4d99-9e6f-bbdb2a4d2e47",
        "title": "Rowan opens it slowly",
        "author": { "id": "10000000-0000-4000-8000-000000000003", "displayName": "Rowan Ash" },
        "depth": 2,
        "status": "published"
      }
    ],
    "currentPartId": "0f05b2c7-fd92-4d99-9e6f-bbdb2a4d2e47"
  }
}
```

**Errors** use the shared envelope `{"error":{"code","message","details":[]}}`:

| Situation                                                                 | Status    | Code                             |
| ------------------------------------------------------------------------- | --------- | -------------------------------- |
| Editing a part that has (or had) a child                                  | 409       | `PART_LOCKED`                    |
| Continuing an ending                                                      | 400       | `ENDING_HAS_NO_CONTINUATIONS`    |
| A non-ending part at level 20                                             | 400       | `MAX_DEPTH_REACHED`              |
| A parent from another opening                                             | 400       | `INVALID_PARENT`                 |
| The same `clientRequestId` with different content                         | 409       | `IDEMPOTENCY_CONFLICT`           |
| Hidden, deleted, or unknown parent, part, or opening; someone else's part | 404       | `NOT_FOUND`                      |
| Signed out / missing CSRF token                                           | 401 / 403 | `AUTH_REQUIRED` / `CSRF_INVALID` |

## Verification

### Environment

Windows 11, Node.js 24.24.0, npm 11.21.3, and PostgreSQL 18.7. Branch `feature/sf-07-community-api`, started from the SF-06 branch and updated with the merged SF-06 review fixes; results below are from the branch after the SF-07 review fix.

### Automated checks

All results below are command exit codes or test counts, run on the real PostgreSQL test database.

| Check                                                                            | Result          |
| -------------------------------------------------------------------------------- | --------------- |
| Lint                                                                             | Passed (exit 0) |
| Format check                                                                     | Passed (exit 0) |
| Unit tests                                                                       | 32/32 passed    |
| Integration tests (all suites)                                                   | 103/103 passed  |
| SF-07 suites (`community-parts`, `community-part-create`, `community-part-edit`) | 29/29 passed    |
| Production build                                                                 | Passed (exit 0) |

The creation and editing suites, which include the concurrency tests, passed three runs in a row.

- Reading (9 tests): Part shape, no emails, oldest-first order with an ID tie-breaker across pages, malformed input, 404 for unavailable openings and foreign or unknown parents, path order, placeholders that never leak hidden text, permission flags for signed-out users, authors, other members, and admins, and the shared serializer redacting every part of a hidden or deleted opening.
- Creation (10 tests): sign-in and CSRF, strict body validation, members continuing each other and adding siblings, ending/foreign/unavailable parents and openings with no rows written, the level-20 rules, exact and conflicting retries, five identical requests at once creating one part, three different requests at once creating three branches, retries never reviving content, and the first contribution racing an SF-06 opening edit.
- Editing and deletion (10 tests): sign-in and CSRF, own-leaf edits, validation without reparenting, 404 for someone else's part (admins included), locks from published, deleted, and hidden children, an edit racing the first child, level-20 edits, deletion keeping descendants readable, deleting an own hidden part, and the real SF-06 moderation routes hiding a part or a whole opening.

### Live check against the running API

A script (not committed) used the three demo accounts against the local development server. It created a temporary published opening, ran the steps below, inspected the database, and then deleted the opening through the admin route. All 15 of its checks passed, summarized below. The public list was back to the two demo openings afterwards. A second run (14/14 checks) was kept for a few minutes so the user could inspect the tree in the browser, then deleted the same way.

1. A signed-out visitor cannot write (401): Passed
2. Mira writes from the opening (201, level 1): Passed
3. Sending the same request twice returns the same part: Passed
4. Rowan continues Mira's part (201, level 2): Passed
5. Mira and the admin write under the same part at the same moment: two branches: Passed
6. Mira cannot edit her part after continuations exist (409 `PART_LOCKED`): Passed
7. Rowan edits his own leaf (200): Passed
8. Rowan cannot edit, and the admin cannot delete, someone else's part (404): Passed
9. Mira deletes her part; Rowan's continuation stays readable under a placeholder: Passed
10. The admin hides a part; readers see a placeholder without its text: Passed
11. Nobody can write under the deleted part (404): Passed
12. Database: four parts with correct parents, levels, and authors; one request record for the repeated send: Passed
13. Cleanup: the opening returns 404 and the public list is unchanged: Passed

### Acceptance criteria

| Criterion                                                                                                     | Evidence                                          |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Member A adds a part, member B adds a child, another request adds a sibling                                   | Creation suite; live check steps 2–5              |
| Path order and child pagination are deterministic and bounded                                                 | Reading suite; level-20 path of exactly 20 parts  |
| Own-leaf edits succeed; any child returns 409, including concurrent first-child and deleted-child cases       | Editing suite; live check steps 6–7               |
| Ending, depth, cross-opening, availability, and ownership violations write no rows                            | Creation and editing suites (row counts checked)  |
| One part for exact retries, 409 for conflicting replays, separate branches for different requests             | Creation suite; live check steps 3 and 5          |
| Deleting or hiding an ancestor redacts it while descendants stay readable; a hidden opening closes every path | Editing and reading suites; live check steps 9–10 |
| Permission flags agree with server authorization; nobody rewrites someone else's contribution                 | Reading and editing suites; live check step 8     |

### Not executed or limits

- SF-07 has no screens. Browser checks of these flows belong to SF-08 and SF-10.
- The rule for continuing your own part still needs confirmation from the other project members (decision 1).
- There is no rate limit on writing continuations; abusive content is handled by SF-06 moderation.
- The CI run is recorded in the pull request.

### Changes after review

Kaan's review of PR #19 asked for one fix: `toPart` with `openingAvailable: false` disabled the actions but still returned `title` and `body`. Both are now `null` for every part of an unavailable opening, while the ID, position, author, and status stay. A regression test builds hidden and deleted openings and serializes their parts with the same query shape SF-09 uses.

## Notes for other issues

- SF-06: its dependency-bound check (hidden parts as placeholders with readable descendants) now passes at the API level through the real moderation routes. The screen-level check remains for SF-08/SF-10.
- SF-08: show "Write another continuation" only when `canContinue` is `true`, and edit/delete controls with `canEdit`/`canDelete`. Keep one `clientRequestId` per submit attempt and reuse it on retry. On 409 `PART_LOCKED`, reload the part and keep the unsaved text for copying.
- SF-09: reuse `partColumns` and `toPart(row, viewerId, { openingAvailable })`; pass `openingAvailable: false` for contributions to a hidden or deleted opening so that title and body are redacted and no action is offered.
