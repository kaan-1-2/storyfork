# SF-05 — Implement the Branching Reader, Saved Progress, and Outcome Tracking

## Outcome

A signed-in reader plays a published story, resumes after reload, reaches an ending, and restarts for another path. Committed progress and author statistics remain correct under double clicks and concurrent requests.

## Dependencies and required reading

Depends on SF-03/SF-04, using SF-02 auth/client. Read `docs/api-contract.md` (Playthrough model, reading/statistics, idempotency), `docs/product-scope.md`, `docs/database-design.md` (transactions), and reader routes in `docs/ui-specification.md`.

## Implementation tasks

- [ ] Implement POST story playthrough, GET own playthrough, POST current choice, and owner-only GET story stats using the contracted payloads.
- [ ] Begin at the saved published start. Validate current-choice membership and expectedStep; derive target/status on the server. Reject unavailable stories and foreign run IDs.
- [ ] Implement row-locked atomic transitions/history and transactional request-id replay for creation/choice selection. Correctly replay a successful ending request before considering the completed-run conflict.
- [ ] Aggregate starts/completions/ending counts from committed runs without double counting. Empty stats return zero values and no reader personal data.
- [ ] Build `/read/:playthroughId`, ordered choices, chapter text/history, pending and retry states, completion/ending screen, and explicit restart confirmation.
- [ ] Connect detail Start/Restart/Resume to the latest own run using the contracted progress query; guest actions lead to login with a safe return path. Do not create a playthrough merely by opening story details.
- [ ] Preserve one clientRequestId per submit/retry, disable duplicate clicks, and recover from 409 stale state by reloading authoritative progress with a clear message.
- [ ] Cover page reload, session expiry, not-found/hidden story, history consistency, and browser navigation. Refreshing must not select another choice or create another run.

## Boundaries

Implement `/me/library?section=progress` here as the reader's progress contract; SF-09 integrates it into the full library. Own stats API; SF-09 owns dashboard presentation. Reuse existing reader styles/shared components; do not expose the complete published graph or let clients submit targetChapterId.

## Acceptance criteria

- [ ] A reader reaches both seeded endings in separate runs and resumes the latest run after reload/sign-in.
- [ ] Run history, current chapter, step, completion state, and DB records agree for every accepted choice.
- [ ] Two requests for the same step commit one transition; the distinct stale request returns 409. Replaying one request ID creates no extra run/history/completion.
- [ ] Reusing an idempotency ID with a different payload returns 409, and failed transactions leave no false successful replay.
- [ ] Another account cannot read/change a run; invalid/foreign choices fail without modifying data.
- [ ] Author statistics match the database, including zero-start stories and retries, and cannot be read by another member.
- [ ] Reader/detail interactions work through the deployed-compatible shared client and on narrow screens with keyboard use.

## Required validation and handoff

Use DB-backed tests for each transition rule, concurrent choices, creation replay, final-choice replay, and ownership. In a browser demonstrate start, reload, resume, ending, restart, expired session, and error recovery. Record expected vs actual starts/completions/ending counts. Supply progress/stat response examples to SF-09.
