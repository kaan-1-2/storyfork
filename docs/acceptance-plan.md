# Acceptance Plan

The scenarios below define release acceptance. Each scenario remains **Not executed** until its evidence is recorded; individual implementation PRs may contain earlier focused verification. SF-12 supplies design-specific evidence; SF-10 and SF-11 must record the tested commit, environment, commands/actions, expected result, actual result, and evidence. Never replace missing evidence with a pass claim.

## Feature scenarios

| ID  | Scenario                                                               | Expected result                                                                                                                                                                | Owner       |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| A01 | Migrate an empty development/test DB; run demo seed twice              | Ordered migrations succeed; no duplicate demo records; documented accounts and content exist                                                                                   | SF-01       |
| A02 | Register, log out, log in, refresh, expire session                     | Correct member session and CSRF rotation; logout invalidates server session; private screens recover safely                                                                    | SF-02       |
| A03 | Create/edit/delete an own draft through web                            | API/DB and visible editor agree; another member cannot access its graph or mutate it                                                                                           | SF-03/04    |
| A04 | Publish incomplete/cyclic/unreachable graph, then correct it           | Invalid graphs return actionable diagnostics; valid graph publishes and appears in discovery                                                                                   | SF-03/04    |
| A05 | Read both ending paths, resume after reload, restart                   | Server-driven choices, durable progress, two outcomes; starts/completions match DB; published graph immutable                                                                  | SF-05       |
| A06 | Admin creates/edits/publishes/deletes official opening                 | Admin UI and public visibility match; member cannot call admin endpoints                                                                                                       | SF-06       |
| A07 | Member A adds part, member B continues it and creates sibling branch   | Both authors are attributed; independent branches persist and can be read                                                                                                      | SF-07/08    |
| A08 | Edit a leaf before/after another user adds its first child             | Before succeeds; after returns 409; no lost child or overwritten published parent                                                                                              | SF-07       |
| A09 | Add below ending, foreign parent, unavailable part, and depth 20       | Requests rejected; depth 20 itself must be ending; no invalid rows committed                                                                                                   | SF-07       |
| A10 | Delete/hide a parent with descendants                                  | Placeholder redacts text and preserves descendants; whole-opening hiding disables all public paths                                                                             | SF-06/07/08 |
| A11 | Save/remove favorite and bookmark, reload; inspect as another account  | Durable private library, safe repeated PUT/DELETE, no cross-user leakage                                                                                                       | SF-09       |
| A12 | Search/filter/page both catalogues; empty/no-match/service error       | Stable results, correct pagination and URL state, clear empty/retry UI                                                                                                         | SF-04/08    |
| A13 | Two same-step choices and repeated same request IDs                    | One transition; stale competing request 409; exact replay unchanged; mismatched replay 409                                                                                     | SF-05/10    |
| A14 | Duplicate and concurrent community submits                             | Same request creates one part; distinct requests create siblings; opening/parent locks enforce edit rules                                                                      | SF-07/10    |
| A15 | Missing session, missing CSRF, wrong origin, invalid role, foreign IDs | Documented 401/403/404, zero unauthorized writes; safe errors without internals                                                                                                | SF-02/10    |
| A16 | HTML/script payload and long unbroken text                             | Content shown as plain text; layout remains contained; no script execution                                                                                                     | SF-04/08/10 |
| A17 | Narrow screens and keyboard-only navigation                            | Core flows at 360/768/1440px, visible focus/labels, no page overflow, usable dialogs                                                                                           | SF-12/10    |
| A18 | Fresh deployed browser, direct nested URL, backend restart             | HTTPS/cookies work; SPA routes reload; data survives restart; health and core flows succeed                                                                                    | SF-11       |
| A19 | Cross-screen design consistency and feedback states                    | Shared tokens/components across all implemented routes, readable hierarchy, consistent loading/empty/error/success/locked/session states, and real-data flow regression checks | SF-12/10    |

SF-12 records focused A17/A19 design evidence in `docs/design-review.md` before SF-10 repeats final integrated acceptance. SF-12 depends on the feature interfaces, not on completed SF-10/SF-11; SF-10 final acceptance includes SF-12.

## Required negative coverage

Use at least two members and an admin. Exercise ownership on stories, chapters, choices, playthroughs, parts, favorites, bookmarks, and statistics. Test anonymous requests before CSRF checks and authenticated requests with missing/wrong tokens. Verify a request rejected by the server did not alter database rows. Use a separate test database and deterministic fixtures; do not run destructive fixtures on a deployed demo database.

Concurrency tests must submit competing requests together against a real PostgreSQL-backed API and inspect committed state. Mock-only tests cannot establish transaction correctness.

## Requirement coverage

| Assignment area                                | Planned evidence                                                  | Issues                     |
| ---------------------------------------------- | ----------------------------------------------------------------- | -------------------------- |
| React + Tailwind and responsive navigation     | Real screens, production build, viewport evidence                 | SF-01/04/08/09/12/10       |
| Express REST API, structured JSON, validation  | API contract, routes/services/repositories, negative tests        | SF-01/02/03/06/07/10       |
| Database persistence and schema                | Migrations, seed scripts, ER diagram, restart persistence         | SF-01/03/05/07/11          |
| Complete CRUD module                           | Branching draft management through web and API                    | SF-03/04                   |
| Frontend/backend integration and interaction   | Search/filter, story reader, continuation forms                   | SF-04/05/08/09             |
| Nontrivial full-stack feature                  | Graph publication/reading and collaborative continuation branches | SF-03/05/07/08             |
| Authentication/authorization where relevant    | Session lifecycle, owner/admin checks, CSRF                       | SF-02/06/10                |
| Public frontend/backend deployment             | Public origin, reachable API health, deployment demo              | SF-11                      |
| GitHub, report, presentation, submission links | Reviewed PRs, report.pdf, presentation.pdf, links.txt             | All / submission checklist |
| Group participation and understanding          | Per-member contributions and presentation sections                | All / submission checklist |

Academic evidence is coordinated through `docs/submission-checklist.md`; it is required in addition to the twelve implementation issues.

## Execution record format

```text
Scenario ID:
Commit / PR:
Date and tester:
Environment (Node/PostgreSQL/browser/device/deployed URL):
Prerequisites and fixture:
Commands or exact actions:
Expected result:
Actual result and evidence:
Status: Passed / Failed / Blocked / Not executed
Failure owner / linked issue:
Rerun result:
Remaining limits:
```

SF-10 may put records in `docs/testing-results.md`; SF-11 adds deployment-specific records. Record actual outcomes once executed. A blocker in publication, permissions, persistence, either main reading flow, or required interface usability prevents release acceptance.
