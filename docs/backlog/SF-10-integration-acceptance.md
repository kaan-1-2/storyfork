# SF-10 — Verify Full-Stack Integration, Security, and Responsive Flows

## Outcome

The integrated application passes both end-to-end storytelling flows, rejects unauthorized operations, and remains usable on different screen sizes. This acceptance complements each feature's tests; it does not replace them.

## Dependencies and required reading

Final acceptance depends on SF-02–SF-09 and SF-12 visual improvements; prepare fixtures/test harness earlier. Read every scenario in `docs/acceptance-plan.md`, the API contract, product scope, UI specification, and actual setup guide. Use the integrated commit, not isolated feature mocks.

## Implementation tasks

- [ ] Start from documented clean environment with PostgreSQL 18/migrations/seed; run required quality commands and record actual environment/server version/commit/results.
- [ ] Execute A01–A17 and A19, including full draft CRUD/publication, both ending paths, reload/resume/restart, two-member community branches, placeholder traversal, moderation, library, stats-vs-DB checks, and the integrated SF-12 design result. Review SF-12's `docs/design-review.md` evidence and rerun the required interface checks on the integrated commit.
- [ ] Add focused automated regression coverage where missing for graph validity, unauthorized nested IDs, CSRF/session lifecycle, cross-opening constraints, idempotency, and real concurrent writes.
- [ ] Verify member A/B/admin separation on every new endpoint family. Test missing session, missing/wrong token, wrong origin, role spoofing, another user's IDs, and no unauthorized DB mutations.
- [ ] Inspect browser behavior at 360/768/1440px: navigation, editor, readers, forms, dialogs, library/admin layouts, overflow, contrast, keyboard focus, labels, reduced motion, and long plain-text content.
- [ ] Exercise loading/empty/offline/retry/stale-step/locked-edit/session-expiry states. Verify failed writes preserve text and retries do not duplicate records.
- [ ] Record failures against the responsible issue, coordinate owner fixes, and rerun the affected scenario plus necessary regression checks. Do not hide a blocker by changing expected behavior silently.
- [ ] Write `docs/testing-results.md` with executed commands/actions, expected/actual results, evidence, failures/reruns, and explicit unexecuted or limited checks.

## Boundaries

Keep fixes focused on acceptance failures; coordinate domain changes with the original owner and contract. Do not add unrelated features or claim automated accessibility/security certification. Deployment-specific A18 belongs to SF-11 and remains not executed until tested there.

## Acceptance criteria

- [ ] Both core flows work through the real frontend/API/PostgreSQL stack and survive reload with correct persistent data.
- [ ] Web/API/database values match for progress, ending counts, part ancestry, favorites, and bookmarks.
- [ ] Required negative/concurrency checks pass against the real API and database; no unresolved blocking auth, data-integrity, or flow defect remains.
- [ ] Required viewport/keyboard and error-state checks are executed with reproducible evidence.
- [ ] CI/build/relevant suites pass at the tested commit; any remaining non-blocking limit has clear impact and tracking.
- [ ] Report separates Passed, Failed, Blocked, and Not executed; no unexecuted scenario is declared passed.

## Required validation and handoff

Deliver the execution report, automated regression tests, failure fixes, and reproducible fixtures. A teammate should rerun the two demo flows from the guide. Give SF-11 and the team's submission coordinator the tested commit, remaining limits, and screenshots without credentials or private session data. If acceptance exposes a visual regression, coordinate a focused SF-12 follow-up and rerun it; SF-12's initial completion does not depend on this final acceptance.

## Execution evidence

The [local integration report](../integration/sf-10-results.md) records the executed functional/security checks, focused control-contrast fix, browser/SQL evidence, and unexecuted checks. Follow the [acceptance replay](../integration/sf-10-replay.md) for reproducible fixtures and commands. Final acceptance remains blocked on the integrated SF-12 design review and required reruns; this evidence does not mark the issue complete.
