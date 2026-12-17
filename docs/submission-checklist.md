# Academic Submission Checklist

The team owns these academic deliverables separately from the twelve implementation issues. SF-12 covers interface improvement and visual consistency. Completing the product backlog does not automatically complete the academic submission. Assign a coordinator and section owners before final packaging; all members contribute and review their sections. Begin sources early and use the release verified by SF-10 and SF-11 for final evidence.

## Report

- [ ] Maintain sources and diagrams under `docs/report/` and export `report.pdf`.
- [ ] Explain the problem, audience, two user experiences, implemented flows, and final screenshots.
- [ ] Include architecture/folder organization, frontend design, backend routes/JSON/middleware/security, database ER diagram/schema, and PostgreSQL 18 environment.
- [ ] Explain graph validation/authoring/playthrough persistence and collaborative continuations with ownership, branching, edit locks, and concurrency protection.
- [ ] Include executed testing evidence, challenges/lessons, conclusion, remaining limits, and references/asset attribution. Reconcile report examples with the actual source, API, and schema; distinguish planned or untested behavior from delivered behavior.

## Presentation and participation

- [ ] Maintain presentation sources and export `presentation.pdf` for the approximately 15-minute group presentation; confirm exact instructor instructions before submission.
- [ ] Cover the problem, both storytelling modes, architecture/database, security/tests, results/limits, and contribution division.
- [ ] Give every member a speaking part and record genuine development/testing/documentation contributions. Everyone must be able to explain their code, APIs, and data model.
- [ ] Rehearse both seeded flows with member A/B/admin sessions and one meaningful backend rule/error. Record the rehearsal duration. Prepare screenshots as a fallback and identify them honestly when used.

## Links and package

- [ ] Create `links.txt` with the public repository, live frontend, public backend/API health, and any other instructor-required links. Check each link from a signed-out browser where appropriate.
- [ ] Include the source repository and reproducible database scripts as required by the assignment; update README to the verified release and link final documentation.
- [ ] Assemble the final ZIP with `report.pdf`, `presentation.pdf`, and `links.txt`, plus any additional instructor-required files. Reconcile exact naming/submission requirements with the current assignment.
- [ ] Extract the ZIP, open/render both PDFs, verify every file/link, and record the final commit/release plus per-member sign-off. Exclude secrets, session data, private database dumps, generated dependencies, and unrelated conversation notes.
- [ ] Confirm assignment coverage in `docs/acceptance-plan.md`, completion evidence for SF-01–SF-12, and no unresolved mandatory requirement or blocking SF-10/SF-11 failure.

Record the coordinator, section owners, release commit, actual output paths, PDF checks, rehearsal duration, ZIP verification, URL results, remaining limits, and team sign-off alongside the final report sources. These items start unchecked; do not claim submission readiness before executing them. The team submits the package to the instructor.
