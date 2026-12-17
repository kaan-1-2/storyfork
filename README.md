# StoryFork

StoryFork is a full-stack interactive storytelling platform with two complementary experiences:

- **Branching Stories:** authors build chapters and choices; readers follow different paths to different endings.
- **Community Stories:** readers continue an official opening, publish their own contribution, and let other members extend or branch from it.

## Project status

This repository contains the project specification, collaboration rules, implementation backlog, and initial directory structure. Application features have not been implemented yet. An issue is complete only after its acceptance criteria have been verified and its pull request has been reviewed and merged.

Track implementation in the [twelve GitHub issues](https://github.com/kaan-1-2/storyfork/issues). Begin with [SF-01: Runnable Foundation](https://github.com/kaan-1-2/storyfork/issues/1), then follow the dependency table in the backlog.

## Planned stack

- Frontend: React, Vite, Tailwind CSS, React Router; JavaScript with ES modules.
- Backend: Node.js 24, Express, REST JSON API.
- Database: PostgreSQL 17, versioned SQL migrations, parameterized queries through `pg`.
- Authentication: PostgreSQL-backed server sessions, HttpOnly cookies, CSRF protection.
- Deployment: one public origin serving the built frontend and `/api/v1`, connected to a managed PostgreSQL database.

Dependency versions and the lockfile will be committed in SF-01. No external content API or paid AI service is required.

## Documentation

| Document | Purpose |
| --- | --- |
| [Product scope](docs/product-scope.md) | Features, roles, limits, and domain rules |
| [Collaboration guide](docs/collaboration.md) | Ownership, branches, reviews, and completion rules |
| [API contract](docs/api-contract.md) | Endpoint access, payloads, responses, and errors |
| [Database design](docs/database-design.md) | Tables, constraints, transactions, and ER diagram |
| [UI specification](docs/ui-specification.md) | Screens, routes, design rules, and accessibility |
| [Acceptance plan](docs/acceptance-plan.md) | Reproducible test scenarios and requirement coverage |
| [Setup and demo guide](docs/demo-guide.md) | Required environment and planned demonstration |
| [Backlog](docs/backlog/README.md) | Twelve implementation issues and dependencies |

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

Read the product scope and collaboration guide before starting an issue. Follow [the setup guide](docs/demo-guide.md) after SF-01 supplies the executable setup commands. Do not treat the planned commands or unexecuted checks as working features.

## Academic deliverables

The final release includes the source repository, database scripts, public application and API URLs, `report.pdf`, `presentation.pdf`, and `links.txt`. The submission checklist is tracked by SF-12.
