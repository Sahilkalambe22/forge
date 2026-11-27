# Forge Design-Partner Pilot

## Purpose

Validate that Forge's reviewed rename workflow is accurate, useful, and trusted by MERN teams before adding more frameworks or autonomous operations.

This is a five-to-ten team pilot. It is not a public launch.

## Pilot Scope

Each participant uses the same workflow:

1. Run `forge analyze` on a non-production repository or branch.
2. Run `forge plan "rename component OldName to NewName"`.
3. Review the impact summary and unified diff.
4. Run `forge apply` only after confirmation.
5. Review the typecheck and test summary.

The pilot covers component renames only. Participants must keep a normal source-control review and rollback path. Forge does not replace code review.

## Entry Criteria

Before inviting a team, confirm all of the following:

- `npm test`, `npm run lint`, `npm run typecheck`, and `npm run validate` pass on the pilot build.
- The team has a React, Express, or Mongoose codebase that can be tested locally.
- The team has a maintainer available to review changes.
- The team agrees not to run Forge against production branches during the pilot.

## Data Collection

Record one row per reviewed request. Do not collect repository contents, source code, credentials, or prompts beyond the normalized request category.

| Field | Example | Why it matters |
| --- | --- | --- |
| Team and repository pseudonym | `team-03`, `web-app-a` | Cohort and repeat use |
| Request category | `component-rename` | Current product scope |
| Preview result | reviewed / rejected | Trust in recommendations |
| Files proposed | `2` | Change scope |
| Applied | yes / no | Preview-to-apply rate |
| Validation result | typecheck/test passed, failed, skipped | Safe outcome |
| False positive | yes / no | Incorrect or unnecessary proposed change |
| False negative | yes / no | Required change Forge omitted |
| Rollback needed | yes / no | Safety failure |
| Time to reviewed change | minutes | User value |
| Free-text reason | short, redacted | Product learning |

Use a participant-owned spreadsheet or form for this data. Telemetry must be opt-in and send no code content.

## Weekly Metrics

Calculate these metrics across completed sessions:

- Preview-to-apply rate: applied previews / reviewed previews.
- Validation pass rate: applies with successful available checks / applies.
- Rename precision: correct proposed edits / all proposed edits reviewed.
- Rename recall: required edits found / all required edits identified in review.
- Rollback rate: applies requiring rollback / applies.
- Repeat-use rate: teams with a second successful session / active teams.

Treat a missing validation script as `skipped`, never as passed.

## Feedback Questions

Ask after each session:

1. Did the preview explain every file Forge proposed to change?
2. Was any proposed edit unnecessary or missing?
3. Did you understand why Forge considered the change safe to apply?
4. Did the validation summary help you decide whether to keep the change?
5. Would you use this workflow on another non-production branch? Why or why not?

## Success Gates

Do not broaden framework support until the pilot reaches all of these targets over at least 30 reviewed previews:

- At least 90% of reviewed previews are judged useful by participants.
- At least 95% of applied changes pass every available validation check on the first attempt.
- No unresolved unintended-write incident occurs.
- No more than one rollback is attributable to Forge's proposed edits.
- At least half of participating teams complete a second session.

An unintended write, data-loss event, or repeatable incorrect rename pauses new invitations until the issue is fixed and regression-tested.

## Recruitment Message

> We are testing Forge, a reviewed repository-refactoring tool for MERN applications. The pilot supports component renames only, always shows a diff before applying changes, and requires your normal code review. We are looking for teams willing to try it on a non-production branch and share structured feedback. Forge will not collect source code or credentials.

## Pilot Closeout

At the end of four weeks, summarize the weekly metrics, top false-positive and false-negative causes, validation failures, and participant feedback. Make one decision:

- continue the MERN pilot and fix trust gaps;
- prepare a limited beta for the same workflow; or
- stop expansion until the safety and accuracy gates are met.
