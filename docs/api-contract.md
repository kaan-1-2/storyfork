# API Contract v1

This is the implementation contract for the first release. Routes are relative to `/api/v1`. Payload examples illustrate field shapes; IDs in real requests are UUIDs. All endpoints below are implemented; the issue numbers in the headings show where each group was built.

## Transport and conventions

- JSON requests and responses use `application/json`, camelCase keys, UUID identifiers, and UTC ISO 8601 timestamps. All write bodies reject unknown fields and enforce the product's text limits. PATCH requires at least one supported field. A JSON body is not accepted on GET or DELETE.
- Plain-text fields are rendered as text in the browser. `coverKey` is nullable and must be from the bundled catalogue exposed by `GET /catalogue`; arbitrary URLs are rejected.
- Successful single resources and aggregates use `{ "data": ... }`. Lists use `{ "data": [...], "pagination": { "page": 1, "pageSize": 12, "total": 1, "totalPages": 1 } }`. An empty list has `totalPages: 0`. A page beyond the last returns an empty list.
- `page` is an integer >= 1; `pageSize` is 1–50, default 12. Malformed query values return 400. Search `q` is trimmed, at most 120 characters, matched case-insensitively against titles, and parameterized/escaped as literal text, not a SQL pattern supplied by the client.
- Stable ordering uses the selected field followed by UUID as a tie-breaker. Dates sort newest first unless otherwise specified.
- POST creation returns 201, GET/PATCH/PUT/actions normally return 200, DELETE/logout returns 204 without a body. A valid idempotent replay returns the original status and resource, without a second write.
- Request bodies are limited to 64 KiB. Excess returns 413 `PAYLOAD_TOO_LARGE`. Login and registration have documented rate limits returning 429 `RATE_LIMITED` and `Retry-After`.

### Error envelope

```json
{
  "error": {
    "code": "STORY_NOT_PUBLISHABLE",
    "message": "Resolve the chapter issues before publishing.",
    "details": [
      {
        "field": "chapters",
        "resourceId": "chapter-uuid",
        "code": "MISSING_CHOICES",
        "message": "A non-ending chapter needs at least one choice."
      }
    ]
  }
}
```

`details` is always an array, empty when not applicable. Never include SQL, stack traces, credentials, password hashes, or session tokens in errors/logs. Include an opaque `X-Request-Id` response header for troubleshooting.

| Status    | Codes / meaning                                                                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 400       | `VALIDATION_ERROR`, `INVALID_PARENT`, `ENDING_HAS_NO_CONTINUATIONS`, `MAX_DEPTH_REACHED`, `STORY_NOT_PUBLISHABLE`                                                  |
| 401       | `AUTH_REQUIRED`, `INVALID_CREDENTIALS`                                                                                                                             |
| 403       | `FORBIDDEN` for admin-only routes; `CSRF_INVALID` for invalid/missing token or origin                                                                              |
| 404       | `NOT_FOUND` for missing, deleted, unavailable, or another owner's private resource                                                                                 |
| 409       | `EMAIL_IN_USE`, `ALREADY_AUTHENTICATED`, `PUBLISHED_CONTENT_LOCKED`, `PART_LOCKED`, `OPENING_LOCKED`, `STALE_STEP`, `PLAYTHROUGH_COMPLETE`, `IDEMPOTENCY_CONFLICT` |
| 413 / 429 | Payload/rate limits above                                                                                                                                          |
| 500 / 503 | `INTERNAL_ERROR` / `SERVICE_UNAVAILABLE`, safe generic message                                                                                                     |

Authentication is checked before resource ownership; an anonymous protected request returns 401. A signed-in non-owner of a private mutation receives 404. An authenticated member calling an admin route receives 403. A hidden branching story/opening returns 404 publicly, even for its owner through public routes; an owner/admin uses the appropriate management routes.

## Authentication and CSRF

- Session ID is stored in an HttpOnly cookie named `storyfork.sid`; SameSite=Lax, Path=/, Secure in production. PostgreSQL stores sessions. Rotate the session and CSRF token after login/registration. Expire sessions after seven days; logout destroys the server session and clears the cookie.
- `GET /auth/session` establishes an anonymous session when necessary and returns `{user, csrfToken}`. Frontend bootstraps through it, uses `credentials: 'include'`, and sends `X-CSRF-Token` on **all** POST/PATCH/PUT/DELETE requests, including login and registration. Safe GETs never change domain data.
- Validate the token and exact trusted Origin on browser writes. Use the configured public origin and Vite development origin; do not use wildcard credentialed CORS. Same-origin production hosting is the default. Postman/curl tests must bootstrap cookie/token and send the configured Origin too.
- Normal registration/login responses return `{user, csrfToken}`. A user is `{id, displayName, email, role}`; public author summaries are only `{id, displayName}`.
- Passwords: 8–72 UTF-8 bytes, never trim or truncate, bcrypt cost 12 with a per-password salt. Email: trimmed/lowercase, valid, max 254. Display name: trimmed, 3–40 characters. Rate limit the auth routes without trusting arbitrary forwarded IP headers.

| Method/path           | Access           | Body / response data                                                                          |
| --------------------- | ---------------- | --------------------------------------------------------------------------------------------- |
| GET `/auth/session`   | Public           | `{user: User\|null, csrfToken: string}`                                                       |
| POST `/auth/register` | Anonymous + CSRF | `{displayName,email,password}` → 201 session data; duplicate normalized email 409             |
| POST `/auth/login`    | Anonymous + CSRF | `{email,password}` → 200 session data; generic 401 for bad email/password                     |
| POST `/auth/logout`   | Session + CSRF   | No body → 204; safe repeated call with a fresh anonymous session/token                        |
| GET `/health`         | Public           | `{status:"ok"}` when DB available; 503 otherwise; no environment details                      |
| GET `/catalogue`      | Public           | `{genres:[{key,label}], covers:[{key,label,url,attribution}]}`; bundled same-origin URLs only |

Register/login while already authenticated returns 409 `ALREADY_AUTHENTICATED`; the UI redirects signed-in users away from these forms.

## Core response models

`StorySummary`: `{id,title,description,genre,coverKey,coverUrl,author:{id,displayName},publishedAt}`.

`StoryDetail`: StorySummary plus `{status,chapterCount,endingCount}`. Published public responses do not include chapter bodies, graph edges, reader histories, or private draft content. An owner's create/update/editor response may include draft metadata.

`Chapter`: `{id,storyId,title,body,isEnding}`. A `Choice` is `{id,chapterId,label,targetChapterId,position}`. Editor graph: `{story:{id,title,description,genre,coverKey,status,startChapterId,createdAt,updatedAt,hiddenAt},chapters:Chapter[],choices:Choice[]}`.

`Playthrough`: `{id,storyId,step,status,currentChapter:{id,title,body,isEnding},choices:[{id,label,position}],history:[{step,chapterId,choiceId,selectedAt}],endingChapterId,startedAt,completedAt}`. `status` is `active` or `completed`; step starts at 0 and increments after each accepted choice. Initial history is empty. Never expose target IDs for available reader choices or another user's history. A completed playthrough also carries `continuation:{communityStoryId,title}|null`: the available official community opening that continues this ending, so the reader can write what happens next.

`CommunitySummary`: `{id,title,description,genre,coverKey,author:{id,displayName},publishedAt,partCount}`. `partCount` counts available parts; hidden/deleted parts are excluded. Detail adds `{openingBody,sourceStory}`; `sourceStory` is `{id,title,endingTitle}` when the opening continues an ending of a visible published branching story, otherwise null. Public author is the admin who created the opening.

`Part`: `{id,communityStoryId,parentPartId,title,body,author:{id,displayName},isEnding,depth,status,createdAt,updatedAt,hasChildren,availableChildCount,canEdit,canDelete,canContinue}`. Status is `published`, `hidden`, or `deleted`. For hidden/deleted parts, `title` and `body` are null, `canEdit/canContinue` false, but `id`, parent, depth, author attribution, and child counts remain. Public author summaries never include email. Permissions are computed for the current session; server authorization remains authoritative.

## Branching story authoring and discovery (SF-03/SF-04)

| Method/path                  | Access          | Request and response                                                                                                     |
| ---------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| GET `/stories`               | Public          | List StorySummary; `q`, `genre`, `sort=newest\|title`; default newest; only published, visible, non-deleted              |
| GET `/stories/:id`           | Public          | Published StoryDetail; drafts/unavailable 404                                                                            |
| POST `/stories`              | Member          | `{title,description,genre,coverKey?}` → 201 draft metadata                                                               |
| GET `/me/stories`            | Member          | Paginated own non-deleted story summaries with status, hiddenAt, updatedAt; optional `status=draft\|published`           |
| GET `/stories/:id/editor`    | Owner           | Full EditorGraph, including owner-visible moderation status                                                              |
| PATCH `/stories/:id`         | Owner           | Any metadata fields; `startChapterId` may be UUID or null in draft only; returns metadata                                |
| DELETE `/stories/:id`        | Owner           | Logical deletion, 204; repeat for own already deleted resource remains 204                                               |
| GET `/stories/:id/cover`     | Public or owner | The author's own picture as an image; cached under its version; 404 without one or when the story is unavailable         |
| PUT `/stories/:id/cover`     | Owner           | Raw `image/jpeg`, `image/png` or `image/webp`, at most 1 MB → `{coverUrl}`; the content must match the type              |
| DELETE `/stories/:id/cover`  | Owner           | Return to the catalogue cover; 204                                                                                       |
| POST `/stories/:id/chapters` | Draft owner     | `{title,body,isEnding}` → 201 Chapter; max 30                                                                            |
| PATCH `/chapters/:id`        | Draft owner     | `{title?,body?,isEnding?}` → Chapter; reject ending conversion while outgoing choices exist                              |
| DELETE `/chapters/:id`       | Draft owner     | Remove chapter and incoming/outgoing choices, clear start if applicable; 204                                             |
| POST `/chapters/:id/choices` | Draft owner     | `{label,targetChapterId,position}` → 201 Choice; max 3, positions 1–3                                                    |
| PATCH `/choices/:id`         | Draft owner     | `{label?,targetChapterId?,position?}` → Choice                                                                           |
| DELETE `/choices/:id`        | Draft owner     | Delete and normalize remaining positions to 1..n; 204                                                                    |
| POST `/stories/:id/validate` | Owner           | No body; 200 `{valid:boolean,issues:[{field,resourceId,code,message}]}`; does not publish                                |
| POST `/stories/:id/publish`  | Owner           | No body; validate atomically → metadata; invalid 400 with issue details; already-published visible own story returns 200 |

`coverUrl` is null unless the author uploaded a picture; it then takes precedence over `coverKey`. Title search ignores case and Turkish accents and also matches the Turkish title of the bundled stories.

Adding/inserting/moving a choice shifts siblings and keeps contiguous ordering. Position must be 1..n+1 on create and 1..n on update. Draft graph may be incomplete/cyclic while editing, but cross-story/self targets, more than three choices, and choices on endings are always rejected. Chapter/choice mutation on published content returns 409. All same-story graph writes and publication lock the story row; publication cannot race with editing.

## Reading, progress, and statistics (SF-05)

| Method/path                      | Access      | Request and response                                                                                                                                    |
| -------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST `/stories/:id/playthroughs` | Member      | `{clientRequestId}` → 201 Playthrough at start; published visible stories only                                                                          |
| GET `/playthroughs/:id`          | Run owner   | Playthrough; unavailable story 404                                                                                                                      |
| GET `/playthroughs/:id/map`      | Run owner   | Fate map: nodes, edges and the reader’s path. Titles of unvisited chapters are hidden; `share` (percent of readers) appears only with 5 or more readers |
| POST `/playthroughs/:id/choices` | Run owner   | `{choiceId,expectedStep,clientRequestId}` → updated Playthrough                                                                                         |
| GET `/stories/:id/stats`         | Story owner | `{storyId,starts,completions,completionRate,endings:[{chapterId,title,count}]}`                                                                         |

The map answers `{currentChapterId, nodes:[{id,depth,isEnding,visited,known,title}], edges:[{id,from,to,taken,known,label,share}]}`. `title` is null for chapters the reader does not know, `label` is null for forks the reader never stood at, and `share` is null below 5 readers.

Choose only a choice on the current chapter. A choice from another chapter/story returns 400 `VALIDATION_ERROR`. A stale `expectedStep` returns 409 before a second transition. A completed run rejects new requests with 409; a replay of its successful final request still returns the stored success. `completionRate` is completions/starts, 0 when starts=0; frontend formats a percentage. Draft statistics are zero. Logical story deletion prevents stats access; moderation status does not leak reader identities.

## Community stories and continuations (SF-06/SF-07/SF-08)

| Method/path                         | Access     | Request and response                                                                                                            |
| ----------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| GET `/community-stories`            | Public     | Paginated CommunitySummary; `q`, `genre`, `sort=newest\|title`                                                                  |
| GET `/community-stories/:id`        | Public     | Published available opening detail                                                                                              |
| GET `/community-stories/:id/parts`  | Public     | Paginated direct child Part list; omit `parentPartId` for opening children, otherwise UUID; oldest first, stable ID tie-breaker |
| POST `/community-stories/:id/parts` | Member     | `{parentPartId:UUID\|null,title,body,isEnding,clientRequestId}` → 201 Part                                                      |
| GET `/community-parts/:id/path`     | Public     | `{story:CommunityDetail,parts:Part[],currentPartId}` root-to-requested-part ancestry; max 20, includes placeholders             |
| PATCH `/community-parts/:id`        | Part owner | `{title?,body?,isEnding?}` → Part, only available leaf never having children                                                    |
| DELETE `/community-parts/:id`       | Part owner | Logical delete, 204; preserve descendants; repeated own delete returns 204                                                      |

Opening detail plus direct children is the initial reading state. `/path` supplies ancestors; direct child pagination supplies the alternatives after its current part. There is no endpoint that returns an unbounded whole tree. Selecting a child changes the route; reading a public path does not automatically create a bookmark.

Children lists include placeholder rows so descendants remain discoverable. A hidden/deleted part path can be read as placeholders if the opening is available. Creating a child of an unavailable part returns 404. A foreign-story parent returns 400 `INVALID_PARENT` without revealing the foreign content. Creating below an ending or depth 20 returns 400. Creating depth 20 with `isEnding:false` is rejected. Edits racing with first child creation use parent row locks; after a child exists, editing returns 409 `PART_LOCKED`.

## Personal data (SF-09)

| Method/path                              | Access | Request and response                                                                                                                                              |
| ---------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PUT `/me/favorites/:storyId`             | Member | No body; 200 `{storyId,favorited:true}`; visible published branching story only                                                                                   |
| DELETE `/me/favorites/:storyId`          | Member | 204 even if absent; never affects another user                                                                                                                    |
| PUT `/me/bookmarks/:communityStoryId`    | Member | `{partId:UUID\|null}` → `{communityStoryId,partId,updatedAt}`; null bookmarks the opening; part must belong to the opening and be publicly available at save time |
| DELETE `/me/bookmarks/:communityStoryId` | Member | 204 even if absent                                                                                                                                                |
| GET `/me/library`                        | Member | Required `section=favorites\|progress\|bookmarks`, normal pagination                                                                                              |
| GET `/me/contributions`                  | Member | Paginated `{part:Part,story:{id,title},openingAvailable:boolean}` for own parts, newest first                                                                     |

Library `favorites` rows are StorySummary plus `{favoritedAt}`. `progress` rows are `{story:StorySummary,playthroughId,status,step,updatedAt}`, latest run per available story. `bookmarks` rows are `{story:CommunitySummary,partId,updatedAt,partUnavailable}`; a previously bookmarked part may now be a placeholder. Hide/delete of a whole story excludes it from all library sections. Contributions to an unavailable opening return `story:{id,title:null}`, placeholder Part fields and disabled navigation; do not disclose its hidden content. Add/remove favorites never change story statistics.

Personal routes always select the signed-in owner and send `Cache-Control: private, no-store`. Only `section`, `page`, and `pageSize` are accepted for library queries; contribution queries accept only pagination. Unknown query/body fields, malformed IDs, and missing/non-UUID/non-null bookmark positions return 400. No-body operations reject request bodies, including attempted owner IDs. Removing an absent or now-unavailable saved resource remains 204.

Favorites order by `favoritedAt DESC, id ASC`; bookmarks order by `updatedAt DESC, communityStoryId ASC`; contributions order by `createdAt DESC, part.id ASC`. Repeating an existing favorite PUT preserves its original timestamp. Repeating a bookmark PUT for the same position preserves `updatedAt`; moving it updates the timestamp. Saves lock the root story/opening and recheck availability; bookmark part validation uses the shared opening-then-part lock order. A foreign-opening part returns 400 without replacing the existing bookmark. An unavailable target returns 404 without writing. Published endings can be bookmarked, even though they cannot receive new continuations.

## Admin management and moderation (SF-06)

| Method/path                                 | Access | Request and response                                                                                                                                                  |
| ------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET `/admin/community-stories`              | Admin  | Paginated management summaries, including drafts and hidden openings; optional `status=draft\|published`                                                              |
| GET `/admin/community-stories/:id`          | Admin  | Management detail including status, hiddenAt, body, and hasContributions                                                                                              |
| POST `/admin/community-stories`             | Admin  | `{title,description,genre,coverKey?,openingBody}` → 201 draft                                                                                                         |
| PATCH `/admin/community-stories/:id`        | Admin  | Metadata, `openingBody?`, `status?:"published"`; validates publish, locks opening body after first contribution; cannot unpublish                                     |
| DELETE `/admin/community-stories/:id`       | Admin  | Logical deletion, 204                                                                                                                                                 |
| GET `/admin/moderation`                     | Admin  | Required `resourceType=story\|community-story\|community-part`, optional `hidden=true\|false`, `q`; paginated `{id,resourceType,title,status,hiddenAt,author,reason}` |
| PATCH `/admin/moderation/:resourceType/:id` | Admin  | `{hidden:boolean,reason?:string}` → `{id,resourceType,hiddenAt,reason}`; valid resource types above; hide reason required 5–500 characters                            |

Moderation operates on published, non-deleted content only. Unhide clears the reason and hidden timestamp; deletion cannot be reversed here. Moderation responses and management views are private. Admin actions update moderator ID and audit timestamps. There is no public role-changing API.

For `resourceType=community-part`, each moderation row also includes `communityStory:{id,title}` for the part's opening, so moderators can tell continuations with similar titles apart.

## Idempotency and concurrency

`clientRequestId` is a UUID generated once per submit attempt and retained for retries. It is mandatory for playthrough creation, choice selection, and part creation. Store `(userId, operation, clientRequestId)`, a hash of the normalized request/route, response status/body, and resource ID atomically with the mutation. Same key and payload replay the original success; same key with different payload returns 409. Retain these records for the lifetime of the demo data. A replay never revives deleted content; unavailable resource replays return 404 instead of stored private content. The `continuation` of a replayed final choice is checked again, so it is `null` once that community story is hidden or deleted.

Lock existing playthrough rows for transitions, parent/opening rows for community writes, and story rows for graph/publish/delete changes. For community operations acquire opening first, then parent/target part to keep consistent lock order. Recheck availability, ending state, and edit locks inside the transaction. Database constraints remain the final defense against races and foreign-key violations. Retrying a network timeout must not create duplicate content or completions.

## Example full request

```http
POST /api/v1/community-stories/9b14aa18-0451-4d62-9516-936309d74c33/parts
Content-Type: application/json
Origin: http://localhost:5173
X-CSRF-Token: <token returned by auth/session>
Cookie: storyfork.sid=<session cookie>

{
  "parentPartId": null,
  "title": "The Name on the Ticket",
  "body": "The ticket carried my name, although I had never visited the station. At the bottom, someone had written tomorrow's date.",
  "isEnding": false,
  "clientRequestId": "3b37b584-d395-4e15-8d9b-e2eb6ff4061a"
}
```

## Contract change procedure

Update this file and the relevant issue before incompatible work starts. Include representative request/response fixtures in tests, update the shared frontend client and affected screens, and obtain a teammate review. Do not introduce alternate endpoint names or envelopes in individual features.
