test fils -npx tsx packages/(location of the file)

## React component creation

Forge previews every change before it can be applied. The MERN plugin currently supports:

```text
forge plan "create component ProfileCard"
forge plan "create component ProfileCard in src/ui"
forge plan "create component ProfileCard with props 'title: string, count?: number'"
forge plan "create component ProfileCard with props 'title: string' with values 'title: \"Welcome\"' and render in App"
forge plan "add prop 'status: string' to component Button"
forge plan "move component Button to src/ui"
forge plan "delete component Dashboard"
forge plan "create route users"
forge plan "create model User"
forge plan "create model User with fields 'email: string required, age?: number'"
```

Use `forge apply "…" --yes` only after reviewing the preview. When rendering into a parent, Forge validates the component's props and the parent AST before producing an import and JSX edit. It rejects stale, conflicting, or duplicate filesystem edits before writing files.

Moving is intentionally limited to a file containing one React component and no relative imports. Forge updates relative imports from other repository files, then creates the destination file and deletes the original transactionally.

Deletion is only planned when both component-reference and file-dependency intelligence report that the component is unused.

Route creation produces an unmounted Express router and controller under `src/routes` and `src/controllers`; mounting is left for explicit review because server entry points vary by project.

Model creation produces a timestamped Mongoose schema under `src/models`. It supports `string`, `number`, `boolean`, and `date` fields, with explicit `required` constraints; database wiring remains a follow-up step.

Phase 1 — Establish the baseline
Confirm the actual checkout, scripts, and current test results.
- [ ] Inspect git status and recent commits.
- [ ] Run npm run validate and npm run build.
- [ ] Record existing failures before changing anything.
- [ ] Inspect package scripts and current exports if validation fails.

Phase 2 — Complete engine and plugin bootstrap
Ensure the intended plugins are activated before repository construction.
- [ ] Trace the default engine creation path.
- [ ] Define how the host supplies plugins to the engine.
- [ ] Wire MERN activation into the appropriate host or CLI path.
- [ ] Verify React project detection and component discovery through the normal entry point.

Phase 3 — Make edits safe
Prevent partial or unintended repository modifications.
- [ ] Define what happens when any planned operation fails.
- [ ] Prevent workspace application when execution has failed.
- [ ] Validate edit targets and conflicting edits before writing.
- [ ] Add tests for missing, conflicting, and ambiguous rename targets.

Phase 4 — Complete the deterministic core workflow
Make existing capabilities usable through supported entry points.
- [ ] Build and inspect a repository.
- [ ] Run built-in analysis and retrieve useful results.
- [ ] Explain entities, references, and dependencies through intelligence queries.
- [ ] Perform a semantic rename and verify all affected files.
- [ ] Expose the supported engine workflow through the CLI.

Phase 5 — Finalize extension contracts
Make plugin capabilities consistent without unnecessary abstractions.
- [ ] Review executor registration and the existing executor registry.
- [ ] Wire extension points only where the architecture requires them.
- [ ] Verify plugin activation and capability registration with tests.
- [ ] Implement graph removal only when a required operation needs it.

Phase 6 — Expand repository operations
Add capabilities after the existing workflow is dependable.
- [ ] Implement move and create operations as justified by use cases.
- [ ] Implement update and delete with explicit safety rules.
- [ ] Use plugin-owned AST refactors for source-code changes.
- [ ] Add integration tests for each supported operation.

Phase 7 — Add intelligent planning
Introduce natural-language planning without giving up deterministic execution.
- [ ] Define a structured planner input/output contract.
- [ ] Provide relevant repository intelligence to the planner.
- [ ] Validate proposed operations before execution.
- [ ] Keep repository discovery, edits, and validation under Forge's control.
