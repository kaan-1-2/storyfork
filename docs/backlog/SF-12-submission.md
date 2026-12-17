# SF-12 — Prepare the Final Report, Presentation, and Submission Package

## Outcome

The final submission accurately explains the implemented system, demonstrates both experiences, and contains every required file/link. Each team member understands and presents their contribution.

## Dependencies and required reading

Start sources/diagrams early; final content depends on SF-10/SF-11. Read the instructor's final-project assignment, `docs/acceptance-plan.md` coverage, the actual source/API/schema, `docs/testing-results.md`, and verified demo guide. Reconcile instructor-specific naming/submission details with the current assignment rather than guessing them.

## Implementation tasks

- [ ] Write the report source under `docs/report/` and export `report.pdf`: problem/audience, two user experiences, implemented flows/screenshots, architecture diagram/folder organization, frontend design, backend routes/JSON/middleware/security, database ER/schema, testing evidence, challenges/lessons, conclusion and remaining limits.
- [ ] Describe the nontrivial full-stack behavior explicitly: graph validation/authoring/playthrough persistence and collaborative continuations with ownership, branching, edit locks, and concurrency protection.
- [ ] Use actual final API/schema/examples and screenshots from the tested release. Attribute bundled covers/fonts/libraries and any external references. Do not insert private conversation notes or claim planned features are delivered.
- [ ] Prepare presentation source and `presentation.pdf` for the required approximately 15-minute group presentation. Include problem, two-mode demonstration, architecture/database, security/tests, results/limits, and contribution division.
- [ ] Rehearse a bounded demo with member A/B/admin sessions and valid seeded data; prepare screenshots as fallback without presenting a fallback as a live successful test.
- [ ] Record genuine per-member development/testing/documentation/presentation contributions and assign a speaking part to every member. Ensure everyone can explain their code, APIs, and data model.
- [ ] Produce `links.txt` with GitHub, live frontend, public backend/API health, and any instructor-required links. Verify each URL from a signed-out browser where appropriate.
- [ ] Assemble the final ZIP containing `report.pdf`, `presentation.pdf`, and `links.txt` with any additional files explicitly required by the instructor. Check extracted files open correctly; exclude secrets/dependencies/private data.
- [ ] Update README status to the verified delivered state, link final docs/release, and complete a requirement-by-requirement checklist against the assignment.

## Boundaries

Documentation summarizes real work and known limits. It must not hide failed/unexecuted checks or substitute a polished report for missing functionality. Do not submit to the instructor or send messages on the team's behalf unless explicitly authorized separately.

## Acceptance criteria

- [ ] Final report covers the specified technical/academic sections and agrees with source, schema, deployment, and executed tests.
- [ ] Presentation fits the time allocation, includes all members, and demonstrates both modes and one meaningful backend rule/error.
- [ ] Public repository/app/API URLs are verified; final PDFs are readable and links are correct.
- [ ] ZIP contains the required named deliverables and no credentials, session data, generated dependencies, or unrelated conversation notes.
- [ ] Assignment coverage checklist has no unresolved mandatory item; feature/permission/data blockers from SF-10/SF-11 remain resolved at the final commit.
- [ ] All twelve issues can be closed with evidence; remaining optional limits are distinguished from missing mandatory requirements.

## Required validation and handoff

Record presentation rehearsal duration, PDF page/render checks, ZIP content verification, URL results, final release SHA, and per-member sign-off. Report actual output filenames and repository paths. The issue ends with a reviewable submission package; instructor submission remains the team's action unless separately requested.
