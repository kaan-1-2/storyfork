# SF-08 — Build Community Reading and Continuation Writing

## Outcome

A reader explores an official opening and its alternatives, writes a continuation, and can read a different member's extension. The interface makes branching and authorship clear without displaying an unmanageable whole-tree diagram.

## Dependencies and required reading

Depends on SF-04 shared UI, SF-06, and SF-07. Read `docs/ui-specification.md`, community rules in `docs/product-scope.md`, and community/Part response sections in `docs/api-contract.md`. Reuse the auth provider, API client, catalogue, cards, forms, dialogs, and pagination.

## Implementation tasks

- [ ] Build `/community` list with real opening summaries, search/genre/order, pagination, URL state, loading/no-results/error/retry.
- [ ] Build opening route with opening body, authorship, direct child continuation cards, read-existing and write-new actions, and a concise explanation of the mode.
- [ ] Build part route with bounded root-to-current ancestry, author per part, current-position indicator, direct child alternatives/pagination, and navigation back to opening/earlier parts.
- [ ] Add continuation form with title/body limits, ending toggle, safe plain-text preview, remaining depth feedback, and contextual parent summary. Guest writes prompt sign-in with safe return URL.
- [ ] Generate one request ID per submit and keep it on retry; disable duplicate pending submits and navigate to new part only after success. Preserve form text and display field/global errors on failure.
- [ ] Add own-part edit/delete actions using returned permissions and authoritative server responses. Handle 409 child/edit lock with refreshed state while preserving unsaved text.
- [ ] Render ending and hidden/deleted placeholders clearly, keep descendants accessible, and disable continuation on unavailable/ending/depth-20 parts. Show unavailable-opening errors safely.
- [ ] Provide bookmark integration points for SF-09, responsive reading/forms, accessible status changes, and deep-link reload behavior.

## Boundaries

Own the public community screens; admin management stays in SF-06 and library/bookmark persistence in SF-09. Do not simulate contributions in localStorage, duplicate API helpers, add comments/chat, or fetch the unbounded tree. A failed request must not look like a successful published part.

## Acceptance criteria

- [ ] In separate sessions, member A writes from opening, B continues A, and B creates an alternative opening branch; all paths are readable after reload.
- [ ] Choosing an existing child and writing a new continuation are distinct, clearly labelled actions with correct parent IDs.
- [ ] Direct part URLs reconstruct correct ancestry and authorship; alternatives can be paged without losing position.
- [ ] Endings, locked edits, maximum depth, hidden/deleted placeholders, and unavailable openings have clear, correct states.
- [ ] Save/retry never loses typed text or duplicates content; changing parent with unsaved text requires a clear discard decision.
- [ ] Phone/tablet/desktop and keyboard-only use are functional; user HTML remains text; long content does not overflow.
- [ ] Public visitors can read paths while protected writing controls correctly request authentication.

## Required validation and handoff

Record the two-member flow, direct-route refresh, alternative pagination, offline/failed-save retry, lock conflict, deletion placeholder, and ending state. Include narrow/desktop screenshots and run relevant build/tests. Share bookmark button/route integration with SF-09 and avoid claiming its persistence before it exists.
