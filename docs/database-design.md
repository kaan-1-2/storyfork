# Database Design

PostgreSQL 18.x is the persistence layer across local development, integration CI, and deployment. The setup guide defines the shared version policy and records actual patch versions in verification evidence. Use UUID primary keys, `timestamptz` timestamps, foreign keys, transactions, and parameterized queries. SQL column names are snake_case; repositories map them to API camelCase. SF-01 creates this baseline through versioned migrations.

The executable baseline is `database/migrations/001_baseline.sql`, with checksum tracking in `schema_migrations`. The `sessions` table uses sid/sess/expire columns compatible with connect-pg-simple; SF-02 must configure `tableName: 'sessions'` and `createTableIfMissing: false`. `idempotency_requests` permits an uncommitted pending row with null response fields; feature services must populate the complete response within the same transaction before commit.

## Tables

| Table                  | Essential columns and constraints                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `users`                | id, normalized email UNIQUE, display_name, password_hash, role CHECK member/admin, created_at; never expose hash                                                                                                                                                                                 |
| `sessions`             | Session-store adapter's ID/data/expiry columns; expiry index; stores only server-side session data                                                                                                                                                                                               |
| `stories`              | id, author_id FK users, title, description, genre CHECK catalogue, cover_key nullable, status CHECK draft/published/deleted, start_chapter_id nullable, title_tr nullable (migration 004), published_at, hidden_at, moderation_reason, moderated_by FK nullable, created_at, updated_at          |
| `story_covers`         | story_id PK and FK stories, version UUID, content_type CHECK jpeg/png/webp, image bytea CHECK at most 1 MB, created_at (migration 003)                                                                                                                                                           |
| `chapters`             | id, story_id FK, title, body, is_ending, created_at, updated_at; UNIQUE(story_id,id) for same-story FKs                                                                                                                                                                                          |
| `choices`              | id, story_id, chapter_id, target_chapter_id, label, position CHECK 1..3; same-story composite FKs; source != target; UNIQUE(chapter_id,target_chapter_id), UNIQUE(chapter_id,position) deferrable for reordering                                                                                 |
| `playthroughs`         | id, user_id, story_id, current_chapter_id, ending_chapter_id nullable, step >=0, status active/completed, started_at, updated_at, completed_at; composite chapter/story FKs                                                                                                                      |
| `playthrough_choices`  | id, playthrough_id FK, step >=1, choice_id FK, reached_chapter_id FK, selected_at; UNIQUE(playthrough_id,step)                                                                                                                                                                                   |
| `favorites`            | user_id FK, story_id FK, created_at; PK(user_id,story_id)                                                                                                                                                                                                                                        |
| `community_starters`   | id, author_id FK, title, description, genre, cover_key nullable, opening_body, status draft/published/deleted, published_at, hidden_at, moderation_reason, moderated_by, source_chapter_id FK nullable (migration 002), title_tr nullable (migration 004), created_at, updated_at                |
| `community_parts`      | id, starter_id FK, parent_part_id nullable, author_id FK, title, body, is_ending, depth CHECK 1..20, status published/deleted, hidden_at, moderation_reason, moderated_by, created_at, updated_at; UNIQUE(starter_id,id), composite parent FK (starter_id,parent_part_id) referencing same table |
| `community_bookmarks`  | user_id FK, starter_id FK, part_id nullable, updated_at; PK(user_id,starter_id), composite part FK to same opening                                                                                                                                                                               |
| `idempotency_requests` | id, user_id FK, operation, client_request_id UUID, request_hash, response_status, response_body JSONB, resource_id UUID, created_at; UNIQUE(user_id,operation,client_request_id)                                                                                                                 |

`community_starters` is exposed as `community-stories` in the API. Its name distinguishes the opening from user contributions. `community_parts.status` plus hidden_at maps to public status: deleted takes precedence, then hidden, otherwise published. Soft deletion preserves rows and descendants; serializers redact unavailable content.

Enforce trimmed lengths from the product scope in validation and CHECK constraints where practical. The genre catalogue is shared by validation, seed data, and UI. An application-side cover catalogue validates cover keys; do not persist arbitrary remote URLs.

## Referential and behavioral rules

- A story's `(id,start_chapter_id)` refers to `(story_id,id)` in chapters. Add this FK after the two tables exist. A deleted draft chapter clears the start reference inside the transaction before deletion. Do not use a composite `ON DELETE SET NULL` that also nulls the story's own primary key.
- Choice source and target must belong to the same story. Enforce through composite FKs, not just API checks. Delete draft choices referencing a chapter before deleting that chapter.
- Playthrough current/ending chapters belong to the same story. Historical choices remain because published graph content cannot be deleted or edited independently.
- Parent references belong to the same opening. Since parts can only be appended to an existing parent and cannot be reparented, the community graph cannot form a cycle through the API.
- `depth=1` for opening children; otherwise parent's depth+1. Validate under locks. Depth 20 requires `is_ending=true`; enforce the depth/ending relationship with a CHECK too.
- Leaf editing uses `EXISTS` across all children, including hidden/deleted ones. Do not use the public availableChildCount to decide whether editing is allowed.
- Statistics aggregate committed playthrough rows and completed ending IDs; do not keep unrelated counters that drift on request retries.
- Personal data always filters by the authenticated user ID, never a body/query user ID.
- No account hard-delete API is included. Use restrictive FKs for authored content and history. Session expiry cleanup may physically delete expired session rows.

## Transactions and locks

1. Story graph mutation/publication/deletion locks the story row first, validates ownership/status, applies changes, and commits. Publication computes graph validity using the same transaction.
2. A playthrough transition locks its row, checks story availability and expected step, resolves a current choice, inserts one history row, and updates current/ending state. Store its idempotency success in that transaction.
3. Community creation/edit/delete acquires the opening row first, then parent/target part. Recheck visible opening, same opening, ending/depth, and edit rules. Opening editing and first contribution creation share this opening lock.
4. Idempotency keys are claimed transactionally using a unique constraint. A competing identical request waits and replays the committed result; a failed transaction must not leave a permanent successful-looking claim. Reusing a key for different content is a conflict.
5. Moderation changes acquire the same root story/opening lock as related content writes. Use a consistent opening-then-part order to avoid deadlocks.

## Indexes

Index story author/status/updated_at, public status/published_at, chapter story_id, choice chapter_id, playthrough user/story/started_at, playthrough story/status/ending, part starter/parent/created_at, part author/created_at, and bookmark user/updated_at. Unique/FK indexes should match actual queries. A small demo catalogue can use escaped ILIKE title search without an external search service. Check query counts for library and path endpoints; avoid one query per list item.

## ER diagram

```mermaid
erDiagram
  USERS ||--o{ STORIES : authors
  STORIES ||--o{ CHAPTERS : contains
  STORIES ||--o| STORY_COVERS : shows
  CHAPTERS ||--o{ CHOICES : offers
  CHAPTERS ||--o{ CHOICES : targeted_by
  USERS ||--o{ PLAYTHROUGHS : reads
  STORIES ||--o{ PLAYTHROUGHS : played_as
  PLAYTHROUGHS ||--o{ PLAYTHROUGH_CHOICES : records
  CHOICES ||--o{ PLAYTHROUGH_CHOICES : selected
  USERS ||--o{ FAVORITES : saves
  STORIES ||--o{ FAVORITES : saved_as
  USERS ||--o{ COMMUNITY_STARTERS : publishes
  COMMUNITY_STARTERS ||--o{ COMMUNITY_PARTS : contains
  CHAPTERS o|--o{ COMMUNITY_STARTERS : continued_by
  USERS ||--o{ COMMUNITY_PARTS : writes
  COMMUNITY_PARTS o|--o{ COMMUNITY_PARTS : continues
  USERS ||--o{ COMMUNITY_BOOKMARKS : bookmarks
  COMMUNITY_STARTERS ||--o{ COMMUNITY_BOOKMARKS : saved_as
  USERS ||--o{ IDEMPOTENCY_REQUESTS : submits
```

## Migrations and seeds

Use ordered `001_...sql` files and a migration history table. Never change applied migrations. The runner stops on failure, uses transactions where PostgreSQL supports them, and does not print DATABASE_URL. A dedicated test database runs migrations from empty state.

Demo seed identifiers are stable and repeated runs update/create the same records without duplicates. Include admin plus two members; obtain passwords from environment variables, never committed literals. The seed holds five branching stories, one owner-only draft, five official openings (four continue an ending), and a community tree with two authors, siblings, and an ending. Supply long valid bodies and credited cover assets. Test-only fixtures cover hidden/deleted states and depth 20 separately; they need not clutter the demo.

## Migration 002: ending continuations

`community_starters.source_chapter_id` (nullable, references `chapters.id`) links an official community opening to the branching-story ending it continues. When a reader completes a playthrough on that ending, the playthrough response includes the opening as `continuation`, and the opening detail shows the source story. This connects Experience A to Experience B: an ending can become a shared story that readers extend one choice at a time.

## Migration 003: covers of an author's own

`story_covers` keeps one uploaded picture per story, apart from `stories` so that lists never read image bytes. Pictures live in PostgreSQL because the free hosting plan has no lasting disk. `version` changes with every upload and is part of the public URL, which lets browsers cache a picture without ever showing an old one.

## Migration 004: Turkish titles

`title_tr` holds the Turkish title of a bundled story or opening and exists for search only. Members write one title, so theirs stays empty, and changing a title clears the Turkish one.
