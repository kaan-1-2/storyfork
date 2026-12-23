# UI Specification

## Visual direction

A cinema before the film starts: a near-black background, warm light text, candle-gold actions, rounded cards, and generous reading spacing. Three other themes, one of them light, change the colours through the same tokens. Use Tailwind design tokens and shared components. Story text uses a readable serif font with a system fallback; controls use a clear sans-serif. Keep body text at least 16px, reading lines around 60–75 characters, and visible focus outlines. Use bundled assets with attribution or CSS decoration; no required paid assets or content service.

## Cross-team design ownership

Feature owners implement their screens using this shared direction and the SF-04 tokens/components. SF-12 compares the screens produced by different members, agrees on a common visual language with those owners, resolves inconsistencies, and improves the integrated site's appearance. It starts its audit after SF-04 and finishes coverage once the feature screens exist, before final SF-10 acceptance. It preserves routes, permissions, session recovery, domain rules, and working interactions.

Use one token set for surfaces, ink, primary/secondary/destructive actions, spacing, typography, radii, borders, shadows, and layout widths. Reuse shared buttons, inputs, alerts, dialogs, cards, pagination, page headers, and loading/empty/retry patterns. Put final token/component decisions here and executed before/after route/state/viewport evidence in `docs/design-review.md`. Intentional exceptions need a clear reason; adding a page-specific design system is not the default. Review the integrated result with the owners of both storytelling interfaces.

## Routes and screens

| Route                          | Screen and essential behavior                                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                            | Home: five bundled stories offered as doors that open directly in the reader, both modes, sample published cards                                                          |
| `/enter/:storyId`              | Signed-in entry: resumes the open journey or begins one, then opens the reader; a finished story opens its details                                                        |
| `/stories`                     | Branching discovery: title search, genre filter, newest/title order, pagination; filters in URL                                                                           |
| `/stories/:id`                 | Story detail: author, summary, genre, Start/Restart/Resume, favorite action; signed-out action leads to login with local return URL                                       |
| `/read/:playthroughId`         | Reader: current chapter, ordered choices, progress/history, ending and restart; never submits a next chapter ID                                                           |
| `/my-stories`                  | Own drafts/published stories, create, edit metadata, delete confirmation, author statistics                                                                               |
| `/editor/:storyId`             | Metadata/chapter/choice forms, start selection, chapter list, unsaved-change warning, preview, validation results, publish confirmation; published graph fields read-only |
| `/community`                   | Official opening discovery with search/genre/pagination                                                                                                                   |
| `/community/:id`               | Opening body, direct continuation cards, add-first-part action, bookmark opening                                                                                          |
| `/community/:id/parts/:partId` | Selected root-to-part path, author per part, alternative direct children, continue form, ending/placeholder states, save position                                         |
| `/library`                     | Separate tabs for favorites, branching progress, community bookmarks; independently paginated                                                                             |
| `/contributions`               | Current user's contributions with status, story/path links, allowed edit/delete actions                                                                                   |
| `/admin`                       | Admin-only official opening editor/list and moderation filters/actions with hide reasons                                                                                  |
| `/status`                      | System status for the team and the deployment check, not linked in the menu: service and catalogue check, retry, and safe service errors                                  |
| `/admin/openings/:openingId`   | Admin-only editor of one official opening, with preview and publication                                                                                                   |
| `/account`                     | Protected read-only account details and session refresh; no profile/role editor                                                                                           |
| `/login`, `/register`          | Validated auth forms, safe errors, pending state, password visibility control                                                                                             |
| `*`                            | Readable not-found page and navigation home                                                                                                                               |

Return URLs must be same-origin relative paths; reject external or protocol-relative redirect targets. Protected routes handle session loading before deciding to redirect. A 401 after session expiry preserves appropriate unsaved text and asks the user to sign in again; never automatically resubmit a write after authentication.

## Editor interaction

SF-02 also provides `/account`, a protected read-only view of the signed-in user's display name, email, and account type. Its Refresh account action rechecks the server session. No profile/role editing is included. Expired private routes retain component state behind a same-account recovery dialog until the user signs in again or explicitly leaves.

Use ordinary forms, not a drag-and-drop graph editor. A chapter list shows start/ending labels and missing choices. The selected chapter editor includes title, body, ending toggle, and ordered choice rows with a target dropdown. Validate locally for feedback and rely on the backend for authoritative publication checks. Link validation messages to their affected chapter. Preview uses the local saved graph without creating real playthrough statistics. The author must save changes before validation/publishing; publish is disabled while dirty/pending.

## Community interaction

Show the selected path in reading order with authors and clear separators. Display a bounded set of direct next-part cards and paginate alternatives. Offer "Write another continuation" at the opening or any available non-ending part, not only at the newest leaf. A short explanation distinguishes choosing an existing continuation from writing a new one. At an ending, offer alternate paths or return to the opening.

Do not draw the whole community tree. Hidden/deleted parts appear as neutral placeholders with accessible descendants. Edit controls use canEdit; delete uses canDelete. On a 409 edit lock or stale state, reload the affected part's state and explain the conflict while retaining unsaved text for copying. A successful create navigates to the new path; a failed/retried request cannot duplicate a contribution.

The community list stores `q`, `genre`, `sort`, and `page` in the URL. Reading routes store only the direct-alternative `page`; changing that page preserves the writing form and selected parent. Changing the pathname with unsaved writing requires an explicit discard decision. Field validation counts trimmed Unicode code points: title 1–120, body 80–3000. The part-20 ending toggle is checked and locked.

An uncertain create retains one `clientRequestId` together with its normalized title/body, ending flag, and parent. Hold those fields read-only until explicit retry resolves the attempt or the writer discards it. Disable pending duplicate submissions. A 400 permits correction; a 404 or edit-lock conflict retains copyable text while the path/permissions refresh. Recovering a session never resubmits automatically. Drafts stay in component memory, not localStorage. On form entry focus the title; on cancel/save return focus to the reading content.

`CommunityReadingPage` exposes an optional `renderBookmarkAction(position)` slot for SF-09. Its descriptor contains `communityStoryId`, nullable `partId`, `available`, and the local `path`. It targets the selected reading position, not an edited ancestor or child-list page. Hidden/deleted selected parts are unavailable; an unavailable root renders no action. SF-09 supplies authenticated persistence and library behavior. The default screen does not show a nonfunctional bookmark button.

## Personal area implementation (SF-09)

`/library` uses linked sections for Favorites, Reading progress, and Community bookmarks. The URL stores `section` plus independent `favoritesPage`, `progressPage`, and `bookmarksPage` values. Switching sections retains their pages; invalid or emptied last pages are corrected. Favorites open story details; progress resumes the latest run or views its completed ending; bookmarks open the exact saved opening/part. A now-unavailable saved part is described as a preserved path. Unavailable whole stories are excluded by the server.

Story details includes an authenticated favorite action. Community routes supply `BookmarkAction` through the existing reading-page action slot. Both read the actual private library state, disable duplicate pending actions, distinguish successful state from failures, and retain a failed action for explicit retry. Guests receive a same-origin login return link. No library state is simulated in localStorage; changing accounts discards the previous account's private component state.

`/contributions` displays story/parent context and the shared redacted Part cards. Edit/delete visibility follows server permissions. The shared contribution form preserves typed text on errors and edit-lock conflicts; pagination keeps the selected editor and parent unchanged. Unavailable openings omit their titles/text/navigation. Logical removal requires confirmation and preserves descendants.

My stories provides View statistics on each own story card, using `/stories/:id/stats`. It loads on expansion, supplies explicit retry/refresh and zero-data states, and presents starts, completions, formatted completion rate, and an accessible captioned ending-count table. It shows aggregate outcomes without reader identities or private histories.

## Responsive and accessibility requirements

- Test 360px phone, 768px tablet, and 1440px desktop widths; no horizontal page overflow. Stack editor panels and navigation on smaller screens.
- Give interactive controls visible labels and touch targets at least 44×44 CSS px; do not communicate actions by icons alone.
- Meet [WCAG AA text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html): 4.5:1 for normal text and 3:1 for large text. Essential control boundaries and focus indicators need [3:1 non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) against adjacent colors. Include the relevant color pairs/results in the design review rather than inferring compliance from screenshots alone.
- Use semantic headings, buttons, links, labels, error summaries, and `aria-live` for relevant status changes. Associate field errors with inputs.
- Dialogs trap focus, support Escape where safe, and restore focus to the trigger. Avoid destructive changes without a clear confirmation.
- Respect reduced-motion preferences; avoid flashing, forced motion, or animation that delays reading/navigation.
- Every asynchronous list/page has loading, empty, error/retry, and success states. Distinguish no search results from unavailable content.
- Disable duplicate submits during pending requests while keeping idempotency IDs for retries. Cancel/ignore stale search responses.
- Never leave placeholder text, fake statistics, inaccessible tiny text, or debug identifiers in the final UI.

## Reader direction and themes

- Every chapter has its own camera move, light and air (snow, rain, embers, paper, mist), chosen from its text. Sentences trigger single moments in the picture and the sound together; the same moment never plays twice in a row.
- The pulse of the soundtrack follows the sentence on screen: faster in danger, slower or silent in quiet passages. The sound button turns all of it off.
- With reduced motion the scene is a still picture and moments are not shown. Brightness never flashes more than twice in a second.
- The fate map opens from the reader's toolbar and on the ending panel.
- Four themes (Candlelight, Deep sea, Red curtain, Reading room) are chosen in the header and remembered in the browser. The reader itself is always dark.

## Refinements after the integration review

- The logo (`frontend/public/logo.svg`) is an open book from which the paths of a story grow. It is the header mark, the browser tab icon, and the picture of a story without a cover.
- An author can upload a photo as the cover. The browser scales it down first; the form shows it before saving.
- A form that is refused moves the keyboard focus to its first mistake.
- The choice timer never chooses for the reader. Hesitating costs one candle, and the choice stays open.
- Bundled stories remember: some chapters add one line that follows from an earlier choice.
- Spoken names of buttons begin with their visible text. New choices are announced to screen readers.
- Pages and the Turkish story texts load on demand.
