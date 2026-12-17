# SF-04 — Build the Shared Interface, Discovery, and Story Authoring

## Outcome

A member can discover published stories and author, preview, validate, publish, and delete their own branching story entirely through the website.

## Dependencies and required reading

Depends on SF-02/SF-03. Read `docs/ui-specification.md`, `docs/product-scope.md`, `docs/api-contract.md` (catalogue, branching authoring/discovery), and `docs/collaboration.md`. Use the existing auth provider/API client and live backend; coordinate shared component names early with SF-08/SF-09.

## Implementation tasks

- [ ] Apply the agreed reading-room visual style through reusable Tailwind tokens/components: layout, responsive navigation, buttons, labelled fields, status alerts, dialogs, cards, pagination, loading/empty/retry components, and not-found page.
- [ ] Build home and `/stories` with real published data, title search, genre filter, newest/title order, URL query state, pagination, and stale-response handling.
- [ ] Build `/stories/:id` metadata and clear read entry point; connect Start/Resume when SF-05 lands, without pretending an unimplemented reader works.
- [ ] Build `/my-stories` for own draft/published entries, creation, metadata editing, deletion confirmation, and links to editor/statistics.
- [ ] Build `/editor/:storyId`: saved metadata/chapter list, start selection, chapter forms, ending toggle, ordered choice label/target controls, deletion warnings, and chapter-linked validation errors.
- [ ] Add an author preview that follows the saved graph locally without creating real playthroughs/statistics. Handle incomplete graphs with clear feedback rather than hanging.
- [ ] Prevent publish while dirty/pending; require save then backend validation/publish confirmation. Show published graph as read-only while preserving editable metadata.
- [ ] Preserve unsaved form state on API errors and warn on leaving dirty forms. Display server ownership/lock/not-found errors safely.

## Boundaries

Own the shared UI shell and branching discovery/editor screens. SF-05 owns the actual reader and start/resume behavior; SF-09 owns favorites/library/statistics UI. Supply stable shared components and route/action integration points. Do not add drag-and-drop editing, external image uploads, or a second API client.

## Acceptance criteria

- [ ] A member completes create → add valid chapters/choices → preview → validate → publish through real API calls; the published story is discoverable.
- [ ] Full draft CRUD is usable through the UI, including clearing start and invalid references when deleting a chapter.
- [ ] Validation diagnostics take the author to the affected chapter and survive ordinary failed saves without losing text.
- [ ] Search/filter/page state survives reload/back navigation and has distinct loading, no-results, and retry states.
- [ ] Owner-only screens enforce session/ownership and handle deleted/hidden resources without leaking data.
- [ ] Phone/tablet/desktop layouts and keyboard navigation work; dialog focus, labels, contrast, and safe plain-text rendering meet the UI specification.
- [ ] Shared components are reusable by community/personal-area work; no hard-coded demonstration data replaces backend results.

## Cross-team design handoff

Establish and document the shared tokens/components in `docs/ui-specification.md` for every feature owner to reuse. SF-12 later reconciles independently built screens and improves site-wide visual consistency; it does not replace this issue's functional UI or initial shared-component responsibilities. Coordinate early with its owner so ongoing work follows the same visual language.

## Required validation and handoff

Record a browser walkthrough of complete draft CRUD and publication, an invalid graph correction, a failed-request retry, direct-route reload, and 360/768/1440px screenshots. Run relevant frontend checks/build. Document shared components and integration points for SF-05/SF-08/SF-09; do not claim their unimplemented actions are complete.
