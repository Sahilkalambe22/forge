
# CLI Workflow

## 1. Overview

Forge currently provides a command-line interface for interacting with the repository engine.

The CLI exposes the main repository workflows:

- Scan
- Analyze
- Plan
- Preview
- Apply
- Validate

The CLI acts as the user-facing layer. Repository understanding, operation planning, modification execution, and workspace application are handled by the Forge Engine and its underlying components.

## 2. Architecture

The current CLI workflow is:

```text
User Request
     |
     v
   CLI
     |
     v
  Planner
     |
     v
 Forge Engine
     |
     v
  Operations
     |
     v
   Editor
     |
     v
 FileEdit[]
     |
     v
  Workspace
     |
     v
 Repository
     |
     v
 Validation
```

For modification requests, Forge separates planning from application so that the user can review the proposed changes before they are applied.

## 3. Running the CLI

The CLI is currently run through the root npm development script.

```bash
npm run dev -- --help
```

The CLI supports the following commands:

```text
scan
analyze
plan
apply
```

## 4. Scan

Scan discovers repository files and builds the initial repository inventory.

```bash
npm run dev -- scan
```

This command is useful when inspecting a repository through the CLI.

## 5. Analyze

Analyze runs repository analysis and reports available diagnostics.

```bash
npm run dev -- analyze
```

A project path can also be supplied:

```bash
npm run dev -- analyze <projectPath>
```

The analysis output depends on the analyzers and repository information available for the detected project.

## 6. Plan

Plan accepts a request and produces a proposed set of operations.

```bash
npm run dev -- plan "your request"
```

A project path can optionally be supplied:

```bash
npm run dev -- plan "your request" <projectPath>
```

The request is interpreted by the current planner request parser.

### Currently supported request categories

The current CLI request parser supports a limited set of MERN-oriented requests:

- Create a component.
- Create a route.
- Create a model.
- Update a component.
- Move a component.
- Delete a component.
- Rename a supported symbol.

This is not unrestricted natural-language planning.

Requests outside the supported patterns may not produce a valid plan.

## 7. Change Preview

The plan command displays a preview of the proposed changes.

The preview communicates the affected files and the planned content changes.

The current preview formatter generates compact, single-hunk unified-style output.

It is intended to make basic changes reviewable before application.

It is not yet a complete standard unified-diff implementation. In particular, multiple separated changes within one file are not represented as a full set of independent diff hunks.

## 8. Apply

Apply executes a request through the planning and modification pipeline.

```bash
npm run dev -- apply "your request"
```

A project path can optionally be supplied:

```bash
npm run dev -- apply "your request" <projectPath>
```

The normal workflow includes interactive confirmation.

The CLI presents the proposed changes and asks for approval before applying them.

### Skip confirmation

The `--yes` option bypasses the interactive confirmation prompt.

```bash
npm run dev -- apply "your request" --yes
```

Use this option only when automatic approval is appropriate for the environment.

## 9. Post-Application Validation

After applying a change, the CLI invokes project validation.

The current validation helper checks the target project's package scripts.

It runs:

- `typecheck`, when available.
- `test`, when available.

If a script is not present, that check is skipped.

If the target project does not contain a package manifest, validation is skipped.

This is a basic validation workflow. It does not currently guarantee that every project build, lint, test, or runtime check has been executed.

## 10. Error Handling

The CLI reports errors from planning, execution, workspace application, and validation.

An unsupported or unsafe operation should fail rather than silently modifying the repository.

Examples include:

- Unsupported request patterns.
- Missing or ambiguous targets.
- Invalid destination paths.
- Existing destination files.
- Unresolved imports.
- Entry-point move restrictions.
- Unsafe delete operations.
- Workspace validation failures.

The CLI also sets a failure exit code when an error occurs.

## 11. Recommended Workflow

For a normal development task, use the following sequence:

### Step 1: Inspect the repository

```bash
npm run dev -- scan
```

### Step 2: Analyze the repository

```bash
npm run dev -- analyze
```

### Step 3: Review the proposed plan

```bash
npm run dev -- plan "your request"
```

### Step 4: Apply the approved change

```bash
npm run dev -- apply "your request"
```

### Step 5: Review the resulting repository

Inspect the modified files and run any additional project-specific checks required by the repository.

The CLI performs its available post-application validation, but developers remain responsible for reviewing the final result.

## 12. Current Limitations

The current CLI is a functional foundation, not a complete developer-agent interface.

Known limitations include:

- Request parsing supports a limited set of operation patterns.
- The CLI does not yet support unrestricted feature-generation requests.
- Change previews are compact single-hunk previews, not complete multi-hunk diffs.
- Validation depends on scripts defined by the target project.
- Build and lint orchestration are not currently part of the standard post-application validation helper.
- The CLI does not yet provide a persistent conversational session.

These limitations should guide future CLI improvements.

## 13. Future Direction

The CLI can eventually become the primary interface to a broader repository-aware engineering platform.

Potential improvements include:

- More complete request parsing.
- Richer multi-file change previews.
- Explicit validation commands.
- Build and lint orchestration.
- Better operation summaries.
- Structured execution reports.
- Additional repository inspection commands.
- Optional AI-powered planning.

The CLI should remain a thin interface over the deterministic Forge Engine rather than becoming the owner of repository logic.
