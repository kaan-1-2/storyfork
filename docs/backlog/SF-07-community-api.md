# SF-07 — Implement Community Continuations, Paths, and Concurrency Rules

## Outcome

Members append their writing to official openings or existing parts. Other members can extend or branch independently, while author ownership, edit locks, endings, and depth limits remain consistent under concurrent writes.

## Dependencies and required reading

Depends on SF-06 and shared SF-01/SF-02 infrastructure. Read community rules in `docs/product-scope.md`, community/Part/idempotency sections in `docs/api-contract.md`, and composite constraints/lock ordering in `docs/database-design.md`.

## Implementation tasks

- [ ] Implement paginated direct child list, create part, root-to-part path, own-part PATCH, and logical DELETE exactly as contracted.
- [ ] Support null opening parent and existing same-opening parent. Compute depth on the server; do not accept client author/depth/status/ownership fields.
- [ ] Permit sibling branches, reject foreign parent, hidden/deleted parent, ending parent, excessive depth, and non-ending depth 20. Keep paths bounded and avoid returning the entire tree.
- [ ] Lock opening then target/parent consistently across create/edit/delete and admin operations. Recheck opening availability and edit/ending rules within the transaction.
- [ ] Permit own part editing only before any child has ever existed; count deleted/hidden children too. Never reparent an existing part.
- [ ] Implement transactional clientRequestId handling for creation: exact retries yield one part; payload changes conflict; different authors/IDs create independent siblings.
- [ ] Implement placeholder serialization for hidden/deleted parts: redact title/body, preserve path position/descendants, compute current-session permission flags, and prevent hidden text leaking through path or personal responses.
- [ ] Integrate moderation visibility/root body lock from SF-06. Soft deletion must not cascade to descendants or silently invalidate unrelated branches/bookmarks.
- [ ] Add real PostgreSQL tests for these rules and representative concurrent operations; keep fixtures repeatable and test-only extremes separate from public demo data.

## API boundary

Own `/community-stories/:id/parts`, `/community-parts/:id/path`, PATCH/DELETE `/community-parts/:id`, plus reusable Part serializer/availability checks. SF-08 consumes these routes; SF-09 adds contribution/bookmark endpoints using the same serializer. Public authors never include email.

## Acceptance criteria

- [ ] Member A adds a part, member B adds a child, and another request adds a sibling; all persist with correct authors/parent/depth.
- [ ] Path ordering from opening to current part and direct-child pagination are deterministic and bounded.
- [ ] Editing an own leaf succeeds; editing after any child returns 409, including concurrent first-child creation and deleted-child cases.
- [ ] Ending/depth/cross-opening/availability/ownership violations return documented errors with no invalid committed rows.
- [ ] Exact repeated creation produces one part; conflicting replay returns 409; simultaneous different requests create separate branches.
- [ ] Deleting/hiding an ancestor redacts its text while descendants remain readable; hiding the entire opening makes every public path unavailable.
- [ ] Placeholder permission flags and server authorization agree; members/admins cannot rewrite someone else's contribution.

## Required validation and handoff

Run concurrent requests against a real PostgreSQL API, not only mocks. Inspect rows for duplicate creation, depth, parent references, child locks, and redaction. Provide request/response fixtures for normal, ending, locked, deleted, and hidden path states to SF-08/SF-09. Record outcomes and unresolved limitations in the PR.
