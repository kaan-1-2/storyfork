# Testing Results

Results of the current build, run on 23 December 2026 on macOS with Node.js 24.24, PostgreSQL 18 and Google Chrome. The record of the earlier SF-10 build is kept in [integration/sf-10-results.md](integration/sf-10-results.md).

## Automated checks

| Command                    | What it proves                                                                          | Result                                        |
| -------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------- |
| `npm run lint`             | No errors or warnings                                                                   | Passed                                        |
| `npm run format:check`     | One code style everywhere                                                               | Passed                                        |
| `npm test`                 | Rules without a database: graph checks, bundled stories, director, memories, API client | 86 passed, 0 failed                           |
| `npm run test:integration` | The API against a real PostgreSQL 18, each file in its own schema                       | 130 passed, 0 failed                          |
| `npm run test:e2e`         | Whole journeys in Chrome against the production build                                   | 3 passed, 0 failed                            |
| `npm run build`            | Production bundle                                                                       | Passed, first load 457 kB (131 kB compressed) |

GitHub Actions runs the same commands for every pull request.

## Browser journeys (`tests/e2e/journeys.test.js`)

The journeys use the production configuration, including Secure cookies, the CSRF origin check and the Content Security Policy.

1. A visitor registers, creates a story, uploads a photo as its cover, writes three chapters and two choices, validates and publishes. Another member finds the story, sees the photo, starts reading, reloads in the middle, chooses, and reaches the ending. The database then holds one completed journey.
2. A member continues a shared story, and a visitor without an account reads the new branch.
3. Fifteen page visits, in English and Turkish, in a dark and a light theme, on a desktop and on a 360-pixel phone, are checked with axe-core for WCAG 2.1 A and AA and for sideways overflow.

The third journey found a real defect when it was first run: the spoken names of some Turkish buttons did not contain their visible text. The names were corrected, and the test now protects them.

## Checks by hand

- Bundled stories were played from the first chapter to an ending on desktop and phone sizes, with all four playable moments won and lost.
- Animation was measured in the reader: mostly 60 frames per second on an Apple computer. Other hardware was not measured.
- An independent walk through the whole demonstration, as visitor, two members and administrator, led to the corrections listed in [design-review.md](design-review.md).

## Limits

- No public deployment has been tested yet. HTTPS cookies, deep links and restarts must be checked on the public URL.
- Chrome was the only browser used. Safari and Firefox were not tested.
- axe-core finds many accessibility problems, but not all. No test with a real screen reader was made.
