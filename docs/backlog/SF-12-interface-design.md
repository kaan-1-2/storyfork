# SF-12 — Unify Cross-Team Page Designs and Improve the Interface

## Outcome

Different team members implement different screens. This issue brings those screens together so StoryFork looks and feels like one coherent reading and writing product rather than several independent designs. Agree on a common visual language, reconcile differences, and improve the overall hierarchy, readability, layout, and interaction feedback while preserving the warm reading-room identity and working features. This is an implementation issue, not a report or presentation task.

## Dependencies and required reading

Begin the visual audit and shared-component work after SF-04 establishes the shared UI. Final screen coverage depends on the interfaces delivered by SF-02, SF-04, SF-05, SF-06, SF-08, and SF-09. Coordinate ongoing screen changes with their owners. Complete the visual handoff before SF-10's final integrated acceptance; do not wait for completed SF-10 or SF-11, which would create a dependency cycle.

Read `docs/ui-specification.md`, `docs/product-scope.md`, `docs/collaboration.md`, `docs/acceptance-plan.md` (A17 and A19), the implemented routes and shared components, and the existing API client/session integration. Use `docs/api-contract.md` to preserve permitted actions and error behavior. Report/presentation/package obligations belong to `docs/submission-checklist.md` and are shared by the team.

## Implementation tasks

- [ ] Audit the screens produced by different feature owners side by side. List concrete inconsistencies in spacing, typography, colors, hierarchy, navigation, controls, cards, forms, readers, and feedback. Record affected routes/components and prioritized fixes in `docs/design-review.md`.
- [ ] Agree on one visual direction with the feature owners and reviewer, using the current reading-room style and SF-04 components as the starting point. Document the selected tokens/patterns and any justified exceptions in the UI specification. Give ongoing feature work this guidance early, then reconcile the integrated screens instead of imposing unrelated page-by-page redesigns.
- [ ] Consolidate the existing SF-04 tokens and components into one documented system: off-white surfaces, dark ink, muted plum primary actions, restrained amber accents, spacing scale, type scale, content widths, borders, radii, and shadows. Prefer existing Tailwind/CSS tokens and components over page-specific copies or a new UI framework.
- [ ] Improve the application shell, desktop/mobile navigation, active links, page headers, section hierarchy, cards, filters, pagination, and primary/secondary/destructive actions. Make the two storytelling modes easy to distinguish through clear labels and descriptions while retaining a shared visual identity.
- [ ] Apply the system to home/discovery/detail, branching reader/history/ending, author dashboard/editor/preview, community opening/path/continuation forms, library/contributions, login/register/account/session recovery, admin/moderation, and not-found/permission screens. Use the route matrix in the UI specification; do not leave an implemented screen styled as an unrelated product.
- [ ] Improve story readability: bounded reading width, at least 16px body text, paragraph rhythm, readable author/path/choice information, and safe wrapping for long plain text. Keep editor actions and validation messages clear without obscuring the content.
- [ ] Unify loading, pending, empty, no-results, error/retry, success, locked/hidden/deleted content, and session-expiry feedback. Keep actions visibly labeled; preserve unsaved text, duplicate-submit protection, ownership visibility, safe return paths, and the existing recovery dialog behavior.
- [ ] Refine layouts at 360px, 768px, and 1440px. Stack editor panels, contain tables/cards/forms, keep touch targets at least 44×44 CSS px, and prevent horizontal page overflow. Use semantic controls, visible keyboard focus, associated labels/errors, adequate contrast, and reduced-motion support; avoid decorative motion that delays reading.
- [ ] Update `docs/ui-specification.md` to describe the final tokens, shared components, layout rules, and any agreed visual decisions. Add sanitized before/after screenshots and a route/state/viewport results matrix to `docs/design-review.md`, identifying the tested commit and browser. Mark unavailable or untested states explicitly.

## Boundaries

SF-04 establishes reusable UI and feature owners deliver functional screens; SF-12 consolidates and polishes their integrated result. Do not reimplement their features, replace the authentication/API client, change routes/payloads/permissions/domain rules, add unrequested features, or redesign from scratch. Coordinate a separate reviewed change if an actual feature defect blocks visual validation. Use bundled attributed assets and real data, with no required paid assets or external content service. Do not use mock-only pages, fake statistics, or hiding required controls to claim a polished complete interface.

## Acceptance criteria

- [ ] Every implemented route in the UI specification uses the agreed tokens and shared components; remaining intentional exceptions have a documented reason.
- [ ] Both storytelling modes have clear entry points and a consistent shell, visual hierarchy, typography, controls, forms, and interaction feedback.
- [ ] Home, discovery, reading, writing, personal, authentication, and admin flows are usable at 360/768/1440px without horizontal page overflow, clipped essential actions, or unreadable story text.
- [ ] Keyboard navigation, visible focus, labeled controls, dialog focus restoration, and reduced-motion behavior are checked. Text contrast meets WCAG AA ratios (4.5:1 for normal text, 3:1 for large text), and essential UI boundaries/focus indicators reach 3:1 against adjacent colors; failures are fixed rather than waived by screenshots.
- [ ] Loading/empty/error/success/locked/unavailable/session-expiry states share clear patterns; a failed write or reauthentication does not lose the user's in-memory draft or automatically resubmit it.
- [ ] Representative real-data flows still work: discover/start/read a story, edit/save a draft, read/add a community continuation, open the library, sign in/out, and use admin navigation with the correct role. Visual changes introduce no route, state, or permission regressions.
- [ ] Lint, formatting, relevant existing tests, and production build pass. The design review includes before/after evidence, route/state/viewport results, actual outcomes, and unresolved limits; missing feature screens remain blocked, not passed.
- [ ] The reviewer and owners of both branching and community interfaces review the integrated visual result against the common direction. Their review and the resolved inconsistencies are recorded. SF-10 receives the final design commit and any remaining non-blocking concerns for independent integrated acceptance.

## Required validation and handoff

Run `npm run lint`, `npm run format:check`, `npm test`, and `npm run build`; run `npm run test:integration` on PostgreSQL 18 if shared session/API behavior is affected. Use the real frontend/backend/seeded database for the browser checks. Record exact commands, browser/viewport, role, route/state, expected/actual result, and screenshots in `docs/design-review.md`. Check representative keyboard-only flows and reduced-motion preference in addition to visual screenshots. New automated tests are needed only for changed behavior, not CSS constants or screenshot counts. Hand off A17/A19 evidence to SF-10; SF-10 still performs final cross-feature acceptance and SF-11 verifies the deployed site. Closing SF-12 requires the interface improvements to be implemented and reviewed, not merely this specification to exist.
