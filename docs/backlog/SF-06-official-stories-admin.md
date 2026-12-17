# SF-06 — Build Official Community Story Management and Moderation

## Outcome

Admins manage official community openings and can hide/unhide published content. Visitors discover/read available openings; ordinary members cannot perform admin operations.

## Dependencies and required reading

Depends on SF-02/SF-03. Reuse SF-04 shared UI once available; backend and basic management work can start earlier. Read `docs/api-contract.md` (community summaries, admin/moderation), `docs/product-scope.md`, `docs/database-design.md`, and admin/discovery routes in `docs/ui-specification.md`.

## Implementation tasks

- [ ] Implement public list/detail `/community-stories`, with title search, genre, ordering, pagination, and only visible published records.
- [ ] Implement admin list/detail/create/update/publish/delete routes for official openings, with complete validation, draft state, one-way publication, and logical deletion.
- [ ] Allow opening body editing only before any contribution exists; lock the opening row for edits and coordinate the same lock protocol with SF-07 first-part creation.
- [ ] Implement admin moderation list and hide/unhide actions for story, community-story, and community-part, including reason validation, moderator attribution/timestamps, and published/non-deleted checks.
- [ ] Ensure public story/opening endpoints and dependent paths/library serializers observe moderation availability; do not expose hidden text through ordinary detail or personal responses.
- [ ] Build admin navigation/guard, official opening editor/list, publish/delete confirmations, moderation filters/actions, reason entry, and feedback using the shared API client/components.
- [ ] Add tests for public visibility, admin restrictions, deletion, body lock, and hide/unhide behavior. Use community-part fixtures to validate moderation before the contribution UI exists.
- [ ] Extend repeatable demo seed only as necessary; retain valid two-opening and admin fixtures without hard-coded credentials.

## Boundaries

Own official-opening CRUD, public opening catalogue, admin UI, and reusable availability/moderation rules. SF-07 owns part creation/path/edit/delete; SF-08 owns public community UI. Keep hidden descendant traversal behavior compatible with placeholder serialization. An admin can hide another author's text, never rewrite it through ownership bypass.

## Acceptance criteria

- [ ] Admin performs opening create/read/update/publish/delete through web and API; drafts remain private and publication appears in public lists.
- [ ] Opening body changes succeed before contributions and return 409 afterward, including a race with first contribution creation.
- [ ] Anonymous admin requests return 401; signed-in members return 403; body role spoofing cannot grant permissions.
- [ ] Hide/unhide works for all three resource types, records the reason/moderator, and never restores author-deleted content.
- [ ] Hidden/deleted whole stories are unavailable publicly; hidden parts use placeholders and retain accessible descendants after SF-07 integration.
- [ ] Public search/pagination and admin empty/error/pending states function using persistent database data.
- [ ] UI labels, confirmation focus, mobile layout, and plain-text safety follow the shared specification.

## Required validation and handoff

Record admin and member browser/API flows, public visibility before/after moderation, DB audit fields, and invalid reason/role cases. Provide availability helpers and opening-lock convention to SF-07. Rerun part moderation with real SF-07 flows during SF-10; mark any dependency-bound check unexecuted until then.
