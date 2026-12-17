# Implementation Backlog

These twelve cohesive issues cover the first release. Each issue file is ready to use as a GitHub issue body. Stable SF identifiers remain valid if GitHub assigns different issue numbers. All issues are initially **not implemented** and must remain open until verified.

| Specification                            | GitHub issue                                           | Deliverable                                               | Depends on                                    |
| ---------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- | --------------------------------------------- |
| [SF-01](SF-01-foundation.md)             | [#1](https://github.com/kaan-1-2/storyfork/issues/1)   | Runnable foundation, database, tooling, contract baseline | None                                          |
| [SF-02](SF-02-authentication.md)         | [#2](https://github.com/kaan-1-2/storyfork/issues/2)   | Authentication, authorization, shared API client          | SF-01                                         |
| [SF-03](SF-03-branching-api.md)          | [#3](https://github.com/kaan-1-2/storyfork/issues/3)   | Branching CRUD and publication backend                    | SF-01, SF-02                                  |
| [SF-04](SF-04-discovery-editor.md)       | [#4](https://github.com/kaan-1-2/storyfork/issues/4)   | Shared UI, discovery, authoring, preview                  | SF-02, SF-03                                  |
| [SF-05](SF-05-reader-progress.md)        | [#5](https://github.com/kaan-1-2/storyfork/issues/5)   | Branching reader, progress, outcome statistics            | SF-03, SF-04                                  |
| [SF-06](SF-06-official-stories-admin.md) | [#6](https://github.com/kaan-1-2/storyfork/issues/6)   | Official community stories and moderation                 | SF-02, SF-03                                  |
| [SF-07](SF-07-community-api.md)          | [#7](https://github.com/kaan-1-2/storyfork/issues/7)   | Continuation paths and transaction rules                  | SF-06                                         |
| [SF-08](SF-08-community-ui.md)           | [#8](https://github.com/kaan-1-2/storyfork/issues/8)   | Community reading and writing interface                   | SF-04 shared UI, SF-06, SF-07                 |
| [SF-09](SF-09-personal-area.md)          | [#9](https://github.com/kaan-1-2/storyfork/issues/9)   | Library, contributions, author dashboard                  | SF-05, SF-07, SF-08                           |
| [SF-10](SF-10-integration-acceptance.md) | [#10](https://github.com/kaan-1-2/storyfork/issues/10) | Integration, security, responsive acceptance              | SF-02 through SF-09, SF-12                    |
| [SF-11](SF-11-deployment.md)             | [#11](https://github.com/kaan-1-2/storyfork/issues/11) | Public deployment and reproducible demo                   | Foundation early; final SF-10                 |
| [SF-12](SF-12-interface-design.md)       | [#12](https://github.com/kaan-1-2/storyfork/issues/12) | Cross-team interface polish and design consistency        | Audit after SF-04; final SF-02/04/05/06/08/09 |

## Dependency flow

```mermaid
flowchart LR
  SF01 --> SF02
  SF01 --> SF03
  SF02 --> SF03
  SF02 --> SF04
  SF03 --> SF04
  SF03 --> SF05
  SF04 --> SF05
  SF02 --> SF06
  SF03 --> SF06
  SF06 --> SF07
  SF04 --> SF08
  SF06 --> SF08
  SF07 --> SF08
  SF05 --> SF09
  SF07 --> SF09
  SF08 --> SF09
  SF02 --> SF12
  SF04 --> SF12
  SF05 --> SF12
  SF06 --> SF12
  SF08 --> SF12
  SF09 --> SF12
  SF02 --> SF10
  SF03 --> SF10
  SF04 --> SF10
  SF05 --> SF10
  SF06 --> SF10
  SF07 --> SF10
  SF08 --> SF10
  SF09 --> SF10
  SF12 --> SF10
  SF10 --> SF11
```

Begin deployment feasibility, the SF-12 visual audit, and academic sources early; the arrows show final acceptance prerequisites rather than a prohibition on preparatory work. SF-12 brings the screens built by different members into one shared visual language and improves the overall site; it finishes before SF-10 final acceptance and SF-11 deployment. Academic report/presentation/package work is a separate shared obligation in [the submission checklist](../submission-checklist.md), not a thirteenth issue. SF-06 can establish moderation routes for community parts before SF-07 creates real parts; its final checks must be rerun with SF-07 fixtures during integration.

## Handoff rules

Assign one owner and one reviewer before work starts. Read each issue's referenced documents in the repository. Implement its complete acceptance criteria, not just its task checklist. Capture actual validation in the PR and use `Closes #...` only for complete work. Keep the linked GitHub issue and its specification consistent when the agreed scope changes. Do not assign completion status based on the presence of these Markdown files.
