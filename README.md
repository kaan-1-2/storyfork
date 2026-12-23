# StoryFork

StoryFork is a full-stack interactive storytelling platform with two complementary experiences:

- **Branching Stories:** authors build chapters and choices; readers follow different paths to different endings.
- **Community Stories:** readers continue an official opening, publish their own contribution, and let other members extend or branch from it.

## Project status

The application includes registration and session recovery, branching-story discovery and authoring, saved branching playthroughs, official-opening administration, community reading/writing, private library sections, contribution management, and author statistics. Community paths preserve authorship, support alternatives, and retain drafts during failed saves or edit conflicts. Favorites and saved community positions persist in PostgreSQL. An ending of a branching story can open a community story where readers write what happens next. Final integration acceptance and deployment remain tracked in the backlog. An issue is complete only after its acceptance criteria have been verified and its pull request has been reviewed and merged.

The demo seed ships three branching stories in English and Turkish: _The Bell at Dusk_ (61 chapters, 13 endings), _Lever Nineteen_ (42 chapters, 7 endings), and _Eleven Minutes of Dark_ (45 chapters, 7 endings). Every ending is at least 15 choices away from the opening. A short transition after each choice (`frontend/src/features/reader/transitions.js`) carries the reader into the next chapter. The reader plays like a small game: WebGL scenes, a soundtrack synthesised in the browser, playable moments, candles, and collectible echo shards. Game progress is kept in the browser only.

Track implementation in the [twelve GitHub issues](https://github.com/kaan-1-2/storyfork/issues). Begin with [SF-01: Runnable Foundation](https://github.com/kaan-1-2/storyfork/issues/1), then follow the dependency table in the backlog.

## Stack

- Frontend: React, Vite, Tailwind CSS, React Router; JavaScript with ES modules.
- Backend: Node.js 24, Express, REST JSON API.
- Database: PostgreSQL 18.x, versioned SQL migrations, parameterized queries through `pg`.
- Authentication: PostgreSQL-backed server sessions, HttpOnly cookies, CSRF protection.
- Deployment: one public origin serving the built frontend and `/api/v1`, connected to a managed PostgreSQL database.

Exact dependency versions are pinned in the workspace manifests and root `package-lock.json`. No external content API or paid AI service is required. Bundled illustrations are documented in [the asset catalogue](docs/assets.md).

## Documentation

| Document                                                                 | Purpose                                                       |
| ------------------------------------------------------------------------ | ------------------------------------------------------------- |
| [Product scope](docs/product-scope.md)                                   | Features, roles, limits, and domain rules                     |
| [Collaboration guide](docs/collaboration.md)                             | Ownership, branches, reviews, and completion rules            |
| [API contract](docs/api-contract.md)                                     | Endpoint access, payloads, responses, and errors              |
| [Database design](docs/database-design.md)                               | Tables, constraints, transactions, and ER diagram             |
| [UI specification](docs/ui-specification.md)                             | Screens, routes, design rules, and accessibility              |
| [Acceptance plan](docs/acceptance-plan.md)                               | Reproducible test scenarios and requirement coverage          |
| [Setup and demo guide](docs/demo-guide.md)                               | Required environment and planned demonstration                |
| [Community UI verification and handoff](docs/sf-08-verification.md)      | Community walkthrough, executed checks, and SF-09 integration |
| [Personal area verification and walkthrough](docs/sf-09-verification.md) | Library, contributions, author statistics, and SF-10 handoff  |
| [Submission checklist](docs/submission-checklist.md)                     | Academic report, presentation, links, and final package       |
| [Backlog](docs/backlog/README.md)                                        | Twelve implementation issues and dependencies                 |

## Repository layout

```text
frontend/src/          React application
backend/src/           Express application and data access
database/migrations/   Ordered SQL migrations
database/seeds/        Repeatable development/demo data
tests/integration/     Cross-feature API and browser checks
docs/                  Specifications and setup documentation
docs/backlog/          Reviewed issue descriptions
docs/report/           Report, diagrams, and presentation sources
.github/               Pull request and issue templates
```

## Getting started

Read the product scope and collaboration guide before starting an issue. Follow [the setup guide](docs/demo-guide.md) to create separate databases and a private `.env`, then run:

```sh
npm ci
npm run db:migrate
npm run db:seed:demo
npm run dev
```

Open `http://127.0.0.1:5173`; the backend listens on port 3000. Use Branching stories or Write together to explore the seeded stories. Visitors can read community paths; writing and saving require sign-in. Library contains Favorites, Reading progress, and Community bookmarks. Contributions manages your shared parts; My stories includes per-story aggregate statistics.

Use [the authentication guide](docs/authentication.md) for session/client/middleware integration, rate limits, and the shared member/admin sign-in flow. The seed's account emails are documented in the setup guide; passwords come only from your untracked environment.

Validate with `npm run lint`, `npm run format:check`, `npm test`, `npm run test:integration`, and `npm run build`. Use `npm start` for the built production application; production requires a configured HTTPS public origin. See the guide for environment details and [SF-01 verification](docs/sf-01-verification.md) for actual results and limits.

## Academic deliverables

The final release includes the source repository, database scripts, public application and API URLs, `report.pdf`, `presentation.pdf`, and `links.txt`. The team tracks these academic obligations in the [submission checklist](docs/submission-checklist.md), separately from the twelve implementation issues. [SF-12](docs/backlog/SF-12-interface-design.md) covers interface improvement and visual consistency before final integration acceptance.
