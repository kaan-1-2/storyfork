# SF-09 Personal Area Verification

## Scope and environment

Implemented locally from main `de12d0b`, including merged SF-05/SF-07/SF-08. The change completes private favorites, community bookmarks, Library, Contributions, and per-story author statistics. It reuses the existing PostgreSQL tables, progress/statistics services, Part serializer, community edit/delete endpoints, shared API client/session recovery, and UI components. No migration or dependency change is required.

Executed on Windows with Node.js 24.15.0, npm 11.12.1, PostgreSQL server 18.6, and Chromium. Frontend/API used loopback ports 5173/3000. Integration tests used a dedicated test database and generated schemas, removed afterward. Browser checks used identified temporary accounts and content; cleanup removed those fixtures without changing seeded accounts or their existing content.

## Behavior and API integration

- Personal API ownership always comes from the session. Unsupported owner/query/body fields are rejected. All personal responses use `private, no-store`.
- Favorite and bookmark PUT/DELETE operations are idempotent. A bookmark targets one opening or one available same-opening part. Repeated saves do not duplicate rows or reshuffle unchanged entries.
- Saves use the same root locks as moderation/deletion and recheck availability before committing. Hidden/deleted whole stories are omitted from Library; unavailable contribution/opening text is redacted with the shared serializer.
- Library sections have independent URL pagination. Progress uses SF-05's latest own run. Saved unavailable parts retain their path IDs and open the preserved placeholders.
- Story-detail favorite and community save-position controls load persisted state. Failed or uncertain operations remain explicitly retryable; they never display an unconfirmed success or auto-submit after authentication recovery.
- Contributions reuse the shared editor and authoritative edit/delete permissions. A conflict refreshes permissions while keeping the unsaved draft copyable.
- My stories expands aggregate statistics on demand, including zero-data and error/retry states, percentage formatting, and a captioned endings table.
- Disabled buttons use a blocked-action cursor instead of implying a background load. The editor explains that a target chapter must be created and saved before adding a choice.

## Executed automated checks

| Command                    | Result                                                        |
| -------------------------- | ------------------------------------------------------------- |
| `npm run lint`             | Passed                                                        |
| `npm run format:check`     | Passed                                                        |
| `npm test`                 | 42 passed                                                     |
| `npm run test:integration` | 123 passed on PostgreSQL 18.6                                 |
| `npm run build`            | Passed; existing nonblocking Vite bundle-size warning remains |

`tests/integration/personal-area.test.js` adds 15 real database/API scenarios: authentication, CSRF/origin, owner-field rejection, idempotent and concurrent favorites, exact bookmark targets, foreign/unavailable targets without writes, endings, private isolation, stable pagination, placeholder redaction, whole-root hiding/deletion, contribution permissions, latest progress, statistics versus SQL, and saves racing moderation/deletion locks.

The restart scenario uses the actual frontend adapters and a separately forked backend process with the same PostgreSQL database/session store. Save favorite/bookmark → stop/start → GET verifies persistence. Remove both → stop/start → GET verifies removals remain effective. This is a real process restart, not merely reconstruction of an Express object. Existing SF-02 restart verification remains covered by the shared test helper's explicit generated-schema guard.

Four added unit tests cover independent section pages, saved-position identity, paginated/cancellable lookup, and failure propagation without falsely treating an error as an unsaved state.

## Executed browser evidence

| Scenario                                                                                                 | Expected and actual outcome                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Member A's Library contains 13 favorites and 13 visible bookmarks; an additional saved opening is hidden | Two pages per visible section; hidden opening absent. Switching each section preserves its page in the URL; reload restores it. Removing the last favorite on page 2 returns to the valid first page with 12 items.                                                                                                       |
| Remove/re-add a favorite from story details, then reload                                                 | The button reflects actual persisted state; `aria-pressed` is true only after confirmation/readback.                                                                                                                                                                                                                      |
| Open a bookmarked deleted part                                                                           | Library describes an unavailable saved part; the preserved reader path opens. Saving that unavailable part is disabled; moving the bookmark to the opening succeeds. Removing and re-saving the bookmark both work.                                                                                                       |
| Member B signs in after A                                                                                | Favorites/bookmarks start empty; Contributions contains only B's two parts and no A-only part. Reading progress resumes B's correct latest active run.                                                                                                                                                                    |
| Contributions contains a hidden whole opening and hidden/deleted parts                                   | Whole opening title/body/navigation are absent. Neutral unavailable/hidden/removed cards replace text; action visibility follows the server flags.                                                                                                                                                                        |
| Edit an eligible part from Contributions, preview literal markup, and save                               | Preview/published text remains plain text. Title/body save correctly.                                                                                                                                                                                                                                                     |
| While another edit has unsaved text, B adds a child and A saves                                          | 409 locks the editor, removes Save, and preserves the unsaved text read-only for copying. Escape/Keep writing cancels discarding; explicit confirmation discards.                                                                                                                                                         |
| Remove an own parent from Contributions and open B's descendant                                          | Parent becomes a placeholder; B's later text stays readable.                                                                                                                                                                                                                                                              |
| Stop the API with a favorite action ready; attempt save; restart and retry                               | Failure displays an alert and Retry save without reporting success. Explicit retry saves exactly once and reload confirms it.                                                                                                                                                                                             |
| Expire A's server session before removal; sign back in                                                   | Shared session recovery appears. The removal does not execute automatically; Retry removal is required and succeeds.                                                                                                                                                                                                      |
| My stories statistics for three runs, two completed through different endings                            | UI: 3 starts, 2 completions, 66.7%, one completion per ending. API/integration assertions and direct SQL counts agree. Zero-run stories show 0/0/0% and an explanatory state.                                                                                                                                             |
| Phone approximately 360 CSS px (359 measured), tablet 768, desktop 1440                                  | Library, save controls, Contributions, and stats remain contained without horizontal page overflow. Mobile menu, section links, preview, pagination, form fields, and dialogs work using Enter/Tab/Escape. A 120-character unbroken title and 3000-character preview body remain contained; pagination retains the draft. |

No application error logs were observed at the end of the browser checks. Expected HTTP failures above were intentional. Temporary viewport overrides were reset and the seeded member session restored afterward.

![Desktop library](evidence/sf-09/library-desktop.jpg)

![Phone contributions with unavailable opening](evidence/sf-09/contributions-phone.jpg)

![Tablet aggregate statistics](evidence/sf-09/statistics-tablet.jpg)

## Reproduction and SF-10 handoff

Follow [the setup guide](demo-guide.md) and its Personal area walkthrough. Start from normal migrations and the repeatable demo seed; no undocumented database preparation is needed. Use `mira@example.test` and `rowan@example.test` in separate browser profiles with the private seed password. Never publish those credentials in reports/screenshots.

For an exact statistics comparison, use disposable local content: an author creates/publishes a start with two ending choices; the other member completes one run through each ending and starts a third without completing it. Repeat the final choice request with its original request ID. Expected totals are 3/2/66.7%, with ending counts 1 and 1. Existing seed-account totals may differ because earlier runs remain stored.

For negative checks, save a part then remove/hide it; the bookmark keeps its preserved path. Hide/delete a whole saved opening/story; Library must omit it and Contributions must redact it. Try another opening's part in a bookmark PUT and verify 400 plus an unchanged row. Repeat add/remove requests and inspect unique row counts. Check a second member's personal responses and reject owner-ID overrides.

## Remaining verification limits

- The command results above are local; GitHub clean-install CI is recorded separately on the pull request. Local execution used the already-installed pinned dependencies; the existing Windows workspace-install limitation is recorded in SF-01 verification.
- Physical mobile devices, Safari/Firefox, and screen-reader testing were not executed. Chromium viewport and keyboard checks do not replace SF-10/SF-12 acceptance.
- Live HTTPS hosting, production cookies, and provider restart behavior remain SF-11; the restart check here uses a local backend process and PostgreSQL.
- Save-state lookup uses the existing paginated private-library contract (50 rows per lookup page) and stops when the selected resource is found or the last page is reached. No extra public saved-state fields or undocumented endpoints are introduced.
