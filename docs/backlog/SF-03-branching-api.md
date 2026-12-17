# SF-03 — Implement Branching Story CRUD and Safe Publication

## Outcome

Authors can manage their own draft graph and publish only complete playable stories. Public APIs expose available published stories while keeping drafts and graph content private.

## Dependencies and required reading

Depends on SF-01/SF-02. Read the branching rules in `docs/product-scope.md`, authoring/discovery and model sections in `docs/api-contract.md`, and graph constraints/locking in `docs/database-design.md`. Use existing middleware, transaction, catalogue, and error helpers.

## Implementation tasks

- [ ] Implement public `/stories` search/genre/sort/pagination and `/stories/:id` metadata. Filter deleted/hidden/draft rows and use deterministic ordering.
- [ ] Implement own `/me/stories`, POST/PATCH/DELETE story, and owner-only `/stories/:id/editor`. Logical delete must remove public availability without breaking history.
- [ ] Implement draft chapter/choice CRUD, max limits, same-story and non-self targets, ending constraints, contiguous choice reordering, and clear start/incoming/outgoing references on chapter deletion.
- [ ] Implement a graph validator that reports resource-linked diagnostics: missing start, no ending, unreachable chapters, invalid normal/ending choices, cycles, and paths without endings.
- [ ] Add non-mutating validate action and atomic publish action. Lock the story for all graph writes and publication; rerun validation inside publication's transaction.
- [ ] Enforce one-way publication: graph/start/text are immutable afterward; owner can still update metadata or delete the story. Do not allow hidden content to become public by republishing.
- [ ] Add database-backed tests for ownership, graph validation, ordering/deletion, publication/edit races, invalid inputs, filters, and safe errors.

## API and data boundaries

Implement exactly the branching-authoring/discovery endpoint group in the contract, plus `/me/stories`. Do not implement playthroughs/statistics here (SF-05), admin controls (SF-06), or unrelated UI (SF-04). Public detail never leaks the whole chapter graph. Keep validation reusable by publication and later UI diagnostics.

## Acceptance criteria

- [ ] A member can create/read/update/delete their own draft via API and retrieve its full editor graph.
- [ ] Another member/visitor cannot read private drafts or mutate story/chapter/choice IDs; nested IDs cannot bypass ownership.
- [ ] Incomplete draft editing is supported, but invalid graph publication returns actionable 400 diagnostics without partially publishing.
- [ ] Valid two-ending graph publishes and appears in stable, filtered public lists; hidden/deleted content remains absent.
- [ ] All paths terminate at endings; cycle/unreachable/start/choice cases are covered by meaningful fixtures.
- [ ] Published content changes return 409; metadata editing and logical deletion still work as specified.
- [ ] Reordering and chapter deletion preserve relational integrity; concurrent publish/edit cannot commit an invalid published graph.

## Required validation and handoff

Run real PostgreSQL integration tests and record success/negative API examples. Include fixtures for valid branching, cycle, disconnected chapter, missing choices, ending with choices, foreign IDs, choice position updates, and deletion of the start. Share tested responses with SF-04/SF-05 owners. Document any contract change before dependent frontend work uses it.
