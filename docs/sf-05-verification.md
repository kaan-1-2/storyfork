# SF-05 — Reader, Progress and Statistics

## Implementation

- Start, resume and restart branching story playthroughs.
- Display the current chapter and available choices.
- Persist reading progress and choice history.
- Display completed journeys and ending screens.
- Require confirmation before restarting a story.
- Support idempotent playthrough creation and choice submission.
- Prevent duplicate and stale choice transitions.
- Enforce playthrough ownership and story availability.
- Expose latest reading progress through the library API.
- Expose author-only story statistics.
- Reuse shared authentication, CSRF protection and UI components.

## Verification

### Automated checks

| Check                    | Result       |
| ------------------------ | ------------ |
| Reader integration tests | 13/13 passed |
| Lint                     | Passed       |
| Format check             | Passed       |
| Unit tests               | Passed       |
| Integration tests        | Passed       |
| Production build         | Passed       |

### Manual verification

- Start reading: Passed
- Reader navigation: Passed
- Ending screen: Passed
- Restart flow: Passed
- Progress persistence after refresh: Passed
- Network failure handling: Passed
- Idempotent retry flow: Passed
- Restart cancellation: Passed
- Restart confirmation: Passed
- Unauthenticated reader access: Passed
- Responsive reader layout: Passed

## API endpoints

- POST /api/v1/stories/:id/playthroughs
- GET /api/v1/playthroughs/:id
- POST /api/v1/playthroughs/:id/choices
- GET /api/v1/me/library?section=progress
- GET /api/v1/stories/:id/stats

## Scope boundaries

The personal library interface and author statistics dashboard
remain assigned to SF-09.

Cross-screen visual improvements remain assigned to SF-12.

Choice history displays step numbers and timestamps using
the existing API contract.

## Review status

Local verification completed.
Pull request review and merged integration verification pending.
