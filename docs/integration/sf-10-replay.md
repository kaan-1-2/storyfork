# SF-10 Acceptance Replay

Use a dedicated local development database and a different `_test` database with PostgreSQL 18. Do not reset a teammate's database or run destructive test fixtures against a deployed site. All passwords and session settings belong in untracked configuration.

## Prepare and run

Follow [Setup and Demo Guide](../demo-guide.md) for Node 24/npm 11, database creation and `.env`. From the repository root:

```text
npm ci
npm run db:migrate
npm run db:seed:demo
npm run db:migrate
npm run db:seed:demo
npm run lint
npm run format:check
npm test
npm run test:integration
npm run build
npm run dev
```

Expect the second migration/seed to retain the same demo fixtures. Tests must fail rather than skip when the test database is unsafe/unavailable. Integration tests create and remove only their generated schemas. Inspect `SHOW server_version;`, and record Node/npm/server version and `git rev-parse HEAD` in the execution report.

The normal public origin is `http://127.0.0.1:5173`. If another process uses it, choose an unused port and change `PUBLIC_ORIGIN` to the exact same origin. Set `PORT` to the selected backend port; Vite reads it for the API proxy. For the recorded run, the native PostgreSQL port was 55432, API 3100 and Vite 5174. The frontend can be started with `npm run dev --workspace @storyfork/frontend -- --port 5174 --strictPort`. There is no need to copy another person's private launcher or credentials.

For focused regressions after setup:

```text
node --test tests/integration/integration-acceptance.test.js
node --test --test-name-pattern=A15 tests/integration/integration-acceptance.test.js
```

These tests build their own API/SQL fixtures with independent member/admin sessions. They do not require manually created browser content and do not depend on each other's order. Run the full integration suite for concurrency, depth boundaries, CRUD, session lifecycle and endpoint-specific coverage.

## Two browser journeys

Use separate browser profiles for member A (`mira@example.test`), member B (`rowan@example.test`) and the configured admin. Sign in with your private seed passwords. A new ordinary member account may replace member A; the recorded run registered Avery Vale. Never copy passwords into the report, screenshots or issue comments.

1. As A, create a story titled **The Lantern Test**, genre Adventure and description “A traveller reaches a quiet crossing and chooses which lantern to follow home.” Create the following three chapters:

   | Title         | Ending? | Body                                                                                                                                                                             |
   | ------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | The crossing  | No      | At the crossing two lanterns glow in the evening mist. One shines above a quiet river, while the other marks a path through the trees. You must choose which light to follow.    |
   | River ending  | Yes     | The river lantern guides you to an old ferry. Its keeper recognises your map and takes you safely home beneath a sky full of quiet stars. Your journey ends with a warm welcome. |
   | Forest ending | Yes     | You follow the second lantern between the trees and discover a hidden village of storytellers. They offer a place by their fire, and a new beginning far from the road you knew. |

2. Set The crossing as the start. Validate before adding choices: expect actionable missing-choice/unreachable/ending-path diagnostics and disabled publishing. Add **Follow the river → River ending**, position 1, and **Enter the forest → Forest ending**, position 2. Validate and publish; verify guest discovery and the published graph lock. Cycle detection is separately reproducible in `branching.test.js`.
3. As B, favorite the published story, start reading, reload before choosing, reach the river ending, choose Read again and confirm Restart, then reach the forest ending. Reload Library → Reading progress. A's library must not contain B's saved resources.
4. As A, expand author statistics. Before any extra runs, expect 2 starts, 2 completions, 100%, one completion per ending. Compare with the SQL in [the execution report](../testing-results.md). Every extra accepted restart/run legitimately changes these counts.
5. Create/edit a separate disposable draft and delete it only after the application's explicit confirmation. Verify success, list removal and SQL logical deletion. Keep the published fixture for reading/statistics.
6. As admin, create a Mystery opening **The Shared Lantern**, with a valid description and this body: “The village gate opens at dawn. A lantern waits on the stone step with a letter tied to its handle. There is no name on the envelope, only a drawing of a road that ends at the sea.” Verify draft privacy, edit, publish and public discovery. Use a separate disposable opening for the delete check.
7. As A, write **Avery follows the road** from the opening: “Avery opens the letter and finds a careful drawing of the village as it looked a hundred years ago. The lantern grows brighter whenever it is carried toward the road to the sea.” Edit the leaf and copy its generated URL.
8. As B, follow that URL and write an ending **Rowan reaches the sea**: “Rowan follows Avery to the shore, where an empty boat waits under a pale moon. Together they discover that the lantern belongs to a lighthouse keeper who has been searching for the lost road home.” Save this exact position. Return to Opening and create a different first-part branch. Verify authors, ancestry, ending behavior, bookmark return and reload persistence.
9. As A, check that the continued parent is locked. As admin, hide that parent with a valid reason, open B's child URL, verify a redacted placeholder plus readable descendant, and unhide it. Hide the whole opening and verify direct paths are unavailable; unhide it afterward. API tests additionally cover deletion placeholders and foreign/depth-20 parents.
10. Inspect Contributions and all Library sections under both members. Verify visible contents and private isolation. Use API suites for deterministic multi-page fixtures instead of claiming the small manual lists exercised pagination.

## Recovery and interface checks

- Keep Vite running; stop **only the local API** while an unsaved valid continuation edit is open. Submit: expect an error and unchanged text. Restart the API and explicitly retry. Verify the intended update and no duplicate creation. A Vite proxy failure may be a non-JSON response; it must not be shown as success.
- In the disposable development DB only, expire the current test member's session rows. Submit a valid continuation. Expect the same-account sign-in dialog, unchanged draft and no automatic resubmission. Reauthenticate and explicitly retry once; compare SQL row counts. For example, use the exact test member email in `UPDATE sessions SET expire = now() - interval '1 minute' WHERE sess->>'userId' = (SELECT id::text FROM users WHERE email = '<test-member-email>');`.
- For stale reading, open the same playthrough in two independent sessions of B. Complete a choice in one, then choose from the old step in the other. Expect a conflict warning followed by the committed latest chapter and one history step. The API concurrency test makes this deterministic.
- Preview and publish literal HTML-like text and a long unbroken word in disposable content. Verify visible literal text, no created script/image DOM nodes and no horizontal page overflow.
- Inspect navigation, catalogues, forms/editor/readers, dialogs, personal area and admin at **360, 768 and 1440 CSS px**. Record `innerWidth` and document scroll width; do not assume a tool's requested viewport equals CSS width under browser zoom. Check visible labels, focus/Tab/Escape, skip link, long text, touch targets, loading/empty/error/retry/success/locked states, contrast and an activated reduced-motion preference.
- Review the completed SF-12 `docs/design-review.md` and repeat A17/A19 on the integrated commit. A18 requires the deployed SF-11 environment.

Record actual commands, actions, outcomes, environment, commit and evidence in `docs/testing-results.md`. Use Passed, Failed, Blocked and Not executed explicitly; a successful unit suite cannot substitute for an unexecuted browser or deployed check.
