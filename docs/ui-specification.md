# UI Specification

## Visual direction

A warm reading-room style: off-white background, dark ink text, muted plum primary actions, restrained amber highlights, rounded cards, and generous reading spacing. Use Tailwind design tokens and shared components. Story text uses a readable serif font with a system fallback; controls use a clear sans-serif. Keep body text at least 16px, reading lines around 60–75 characters, and visible focus outlines. Use bundled assets with attribution or CSS decoration; no required paid assets or content service.

## Routes and screens

| Route                          | Screen and essential behavior                                                                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                            | Home: concise explanation of both modes, discover/read/write calls to action, sample published cards                                                                      |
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
| `/login`, `/register`          | Validated auth forms, safe errors, pending state, password visibility control                                                                                             |
| `*`                            | Readable not-found page and navigation home                                                                                                                               |

Return URLs must be same-origin relative paths; reject external or protocol-relative redirect targets. Protected routes handle session loading before deciding to redirect. A 401 after session expiry preserves appropriate unsaved text and asks the user to sign in again; never automatically resubmit a write after authentication.

## Editor interaction

SF-02 also provides `/account`, a protected read-only view of the signed-in user's display name, email, and account type. Its Refresh account action rechecks the server session. No profile/role editing is included. Expired private routes retain component state behind a same-account recovery dialog until the user signs in again or explicitly leaves.

Use ordinary forms, not a drag-and-drop graph editor. A chapter list shows start/ending labels and missing choices. The selected chapter editor includes title, body, ending toggle, and ordered choice rows with a target dropdown. Validate locally for feedback and rely on the backend for authoritative publication checks. Link validation messages to their affected chapter. Preview uses the local saved graph without creating real playthrough statistics. The author must save changes before validation/publishing; publish is disabled while dirty/pending.

## Community interaction

Show the selected path in reading order with authors and clear separators. Display a bounded set of direct next-part cards and paginate alternatives. Offer "Write another continuation" at the opening or any available non-ending part, not only at the newest leaf. A short explanation distinguishes choosing an existing continuation from writing a new one. At an ending, offer alternate paths or return to the opening.

Do not draw the whole community tree. Hidden/deleted parts appear as neutral placeholders with accessible descendants. Edit controls use canEdit; delete uses canDelete. On a 409 edit lock or stale state, reload the affected part's state and explain the conflict while retaining unsaved text for copying. A successful create navigates to the new path; a failed/retried request cannot duplicate a contribution.

## Responsive and accessibility requirements

- Test 360px phone, 768px tablet, and 1440px desktop widths; no horizontal page overflow. Stack editor panels and navigation on smaller screens.
- Give interactive controls visible labels and comfortable touch targets; do not communicate actions by icons alone.
- Use semantic headings, buttons, links, labels, error summaries, and `aria-live` for relevant status changes. Associate field errors with inputs.
- Dialogs trap focus, support Escape where safe, and restore focus to the trigger. Avoid destructive changes without a clear confirmation.
- Respect reduced-motion preferences; avoid flashing, forced motion, or animation that delays reading/navigation.
- Every asynchronous list/page has loading, empty, error/retry, and success states. Distinguish no search results from unavailable content.
- Disable duplicate submits during pending requests while keeping idempotency IDs for retries. Cancel/ignore stale search responses.
- Never leave placeholder text, fake statistics, inaccessible tiny text, or debug identifiers in the final UI.
