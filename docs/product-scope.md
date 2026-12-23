# Product Scope

## Goal and audience

StoryFork gives readers a choice between exploring an author's finished story and collaboratively extending a shared story. The target audience is people who enjoy short fiction, interactive choices, and creative writing. The first release prioritizes complete, understandable flows over a large content catalogue.

## Roles

| Capability                                               | Visitor          | Member | Admin |
| -------------------------------------------------------- | ---------------- | ------ | ----- |
| Discover published stories and read summaries            | Yes              | Yes    | Yes   |
| Read community openings, paths, and public contributions | Yes              | Yes    | Yes   |
| Play branching stories and save progress                 | Sign in required | Yes    | Yes   |
| Create and manage own branching stories                  | No               | Yes    | Yes   |
| Add and manage own community contributions               | No               | Yes    | Yes   |
| Save favorites and community bookmarks                   | No               | Yes    | Yes   |
| Manage official openings and moderate content            | No               | No     | Yes   |

An account can both write and read. Registration always creates a member; it cannot select a role. Admin accounts are provisioned by the documented seed procedure. Moderation hides content; it does not grant permission to rewrite another author's work.

## Experience A: Branching Stories

1. An author creates a draft with title, description, genre, and an optional approved cover key.
2. The author adds chapters and choices with a simple form editor and preview.
3. The backend validates the complete graph before publication.
4. A signed-in reader starts a playthrough, chooses a route, reaches an ending, and can restart or resume later.
5. The author sees aggregate starts, completions, and ending counts.

### Rules

- Genres are `fantasy`, `mystery`, `science-fiction`, `adventure`, and `slice-of-life`.
- Title: 3–120 characters. Description: 20–1000. Chapter title: 1–120. Chapter body: 80–5000. Choice label: 1–120. Text is trimmed before length validation; passwords are never trimmed.
- A story written in the editor has at most 30 chapters and exactly one designated starting chapter when published. The three bundled demo stories are seeded directly and are longer (42 to 61 chapters).
- A normal chapter has 1–3 ordered choices; an ending has no choices.
- A choice targets a different chapter in the same story. Duplicate target choices from one chapter are rejected. Chapter deletion in a draft removes incoming and outgoing choices and clears the start reference if necessary; the UI warns before deletion.
- Drafts may be incomplete. Publication requires every chapter to be reachable from the start, no cycles, valid non-ending choices, and at least one reachable ending. All paths must terminate at endings.
- Publication is one-way in this release. Published chapter text, chapter titles, start chapter, and choices are immutable; metadata remains editable by the owner.
- An owner may delete a draft or published story. Deletion is logical: public access, new reads, and library links disappear while internal relational history is preserved.
- New playthroughs are explicit restarts. Multiple historical runs are retained; the library resumes the latest run. Starting again after an accidental retry must not create duplicates when the same `clientRequestId` is supplied.
- The server determines the next chapter from a valid choice. Clients cannot directly choose the next chapter or set completion status.
- Each choice transition is atomic, ordered by `expectedStep`, and idempotent for a repeated request ID. Completion and ending statistics count a playthrough once.

## Experience B: Community Stories

1. An admin publishes an official opening.
2. A visitor or member reads the opening and available continuations.
3. A member writes a continuation from the opening or a public non-ending part.
4. Other members may extend that contribution or create another continuation from an earlier point.
5. A reader sees the authors along a selected path and can bookmark a position.

### Rules

- Opening metadata uses the same title, description, genre, and cover rules as branching stories. Opening body: 80–5000 characters.
- A continuation has exactly one parent: either the official opening (`parentPartId: null`) or a part belonging to the same opening.
- Part title: 1–120 characters; body: 80–3000. Each part is published immediately; private part drafts are not part of this release. An unsaved form must remain intact after a failed request.
- Multiple children under one parent are allowed. Concurrent writers create separate branches; they never overwrite each other.
- An ending part cannot receive children. A reader can return to an earlier part and choose another path.
- A path permits at most 20 user-written parts; a part at depth 20 must be an ending. The opening is depth 0.
- A member can edit or delete only their own part. Editing is allowed only when no child has ever been created. Deleted/hidden children still count for this lock. Parent checks, editing, and child creation must use the same transaction lock convention.
- A part may be logically deleted even after it has descendants. A hidden/deleted part becomes a placeholder: its body and title are omitted from public responses, but its position, depth, and accessible descendants remain navigable. An unavailable part cannot receive new direct children.
- Deleting a part does not remove descendants. Moderation can restore a hidden part but cannot restore an author-deleted part through the public API.
- An admin can edit an opening's body only while it has no contributions. After the first contribution, the opening body is locked. Metadata may still change. Publishing or adding a first contribution uses the same opening lock.
- Hiding/deleting an entire opening makes its public detail, parts, paths, and bookmarks inaccessible. It does not expose the hidden text through personal library or contribution responses.
- Community stories do not use branching-story choices or playthrough records. They use parent/child paths and one bookmark per account per opening.

## Personal area

- Favorites apply to branching stories only; repeated add/remove operations are safe.
- Library lists favorite stories, latest branching progress, and community bookmarks in separate sections, with pagination for each section through the API.
- Contributions list the current user's parts with their status and navigation links. Unavailable content must not leak hidden/deleted text.
- Author statistics include only the author's own available branching stories. No reader email, password hash, or private path history is exposed.

## Content and interface limits

- Plain text only; never execute or render user content as HTML. Preserve paragraphs and display long words safely.
- Covers come from a small bundled, attributed asset catalogue, selected by `coverKey`. No file uploads, arbitrary remote image fetching, or third-party content API is required.
- Search is case-insensitive title matching. Filters and ordering are defined by the API contract. Lists are paginated.
- Responsive screens, keyboard operation, visible focus, readable contrast, loading, empty, permission, and retry states are required.

## Explicitly outside the first release

AI-generated text, real-time editing, drag-and-drop graph editing, comments, direct messages, payments, social following, advanced recommendations, password reset/email verification, and public account administration are excluded. These are not hidden requirements for closing the initial backlog.

## Release condition

The release is complete when SF-01 through SF-12 satisfy their acceptance criteria, blockers are resolved, both deployed flows are demonstrated, and the team completes `docs/submission-checklist.md`. SF-12 supplies cross-screen interface improvement and visual consistency before final SF-10 acceptance; academic report/presentation/package work remains a separate shared release obligation. Merely merging code or closing an issue is insufficient evidence.
