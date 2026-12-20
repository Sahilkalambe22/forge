
# Modification Engine

## 1. Overview

The Forge Modification Engine is responsible for applying planned repository changes safely and deterministically.

It separates the description of a requested change from the mechanics of modifying files.

The modification pipeline is:

```text
Planned Operations
        |
        v
      Editor
        |
        v
    Executors
        |
        v
   FileEdit[]
        |
        v
    Workspace
        |
        v
  Repository Files
```

The Editor coordinates operation execution. Executors implement individual operations, while the Workspace validates and applies the resulting file edits.

## 2. Core Responsibilities

The modification system has four main responsibilities:

1. Validate whether an operation is supported and safe.
2. Resolve the repository entities or files affected by the operation.
3. Generate deterministic file edits.
4. Apply those edits while protecting the repository from partial or invalid modifications.

The Editor does not directly own every framework-specific transformation. Those transformations can be provided by registered plugin executors.

## 3. Editor

The Editor is the central operation execution layer.

Its responsibilities include:

- Receiving planned operations.
- Selecting the appropriate executor.
- Dispatching operations to built-in or plugin-provided executors.
- Rejecting unsupported or ambiguous operations.
- Collecting generated file edits.
- Handling execution failures.

The Editor coordinates execution but does not replace the responsibilities of the Workspace.

## 4. Executors

Executors implement specific modification operations.

The core currently provides executors for:

| Operation | Responsibility |
|---|---|
| Create | Create new repository files |
| Update | Update supported file content |
| Delete | Remove files or supported entities |
| Move | Move files and update supported relative imports |
| Rename | Rename symbols and update supported references |

Framework-specific operations are registered through plugins.

For example, the MERN plugin provides operations for supported React components, Express routes, and Mongoose models.

### 4.1 Create

Create operations generate new files.

Before applying an edit, the operation must produce a valid target path and file content.

The Workspace subsequently validates the generated edit before applying it.

### 4.2 Update

Update operations modify existing content.

Generic file-content updates are restricted to non-source files.

Generic updates do not directly rewrite JavaScript, JSX, TypeScript, or TSX source files. Supported source modifications must use AST-aware or framework-specific operations.

This prevents unrestricted text replacement from becoming the default source-code editing mechanism.

### 4.3 Delete

Delete operations must establish that the target can be safely removed.

The generic delete executor checks:

- Whether the target entity has references.
- Whether a target file has dependents.
- Whether the file is an entry point.
- Whether the file contains multiple discovered entities.

Unsafe or ambiguous deletions are rejected.

Plugin-specific deletion handlers apply equivalent protections where whole-file deletion is involved.

### 4.4 Move

Move operations relocate supported files and update relative imports.

The generic move executor handles:

- Source and destination validation.
- Entry-point protection.
- Existing destination protection.
- Project boundary checks.
- Relative import resolution.
- Import path rewriting in dependent files.
- Relative import rewriting inside the moved file.

The operation rejects unsupported or ambiguous moves rather than applying incomplete changes.

Current restrictions include:

- Files containing multiple discovered entities cannot be moved by the generic executor.
- Entry-point files cannot be moved.
- Unresolved relative imports cause the operation to fail.
- Re-export-only dependent files are not currently discovered by generic move dependency analysis.

The last limitation means that a file depending on the moved module only through a re-export may not be included in dependency discovery.

### 4.5 Rename

Rename operations update supported symbols and their references.

The refactoring system uses repository intelligence and resolver information to identify affected declarations and references.

Supported rename handling includes:

- Direct exports.
- Aliased exports.
- Import-then-re-export patterns.
- Export-star relationships.
- Supported references across files.

Ambiguous and circular re-export resolution is not treated as a confirmed rename target.

The operation should reject unresolved or ambiguous cases instead of guessing.

## 5. Plugin Operations

Framework-specific transformations belong to plugins.

The core provides operation orchestration and workspace application. Plugins provide framework knowledge and specialized transformations.

The MERN plugin currently includes supported operations for:

- React components.
- Express routes.
- Mongoose models.

Plugin handlers must respect the same safety principles as core operations.

In particular, operations that modify or remove entire files must account for mixed-entity files and entry points.

## 6. FileEdit Contract

Executors generate file edits rather than directly writing to the repository.

The Workspace consumes these edits.

A FileEdit represents a requested filesystem change, such as:

- Creating a file.
- Updating an existing file.
- Deleting a file.

The edit contains the information needed to validate and apply the requested change, including the target path and relevant original or new content.

This separation provides several benefits:

- Executors can be tested without performing filesystem writes.
- Workspace validation is centralized.
- Multiple edits can be applied as one controlled operation.
- Failed applications can be rolled back.
- The modification process remains independent of individual framework plugins.

## 7. Workspace

The Workspace is responsible for applying FileEdit operations to the filesystem.

The current filesystem workspace provides several safety mechanisms.

### 7.1 Path validation

The Workspace validates edit paths and protects the project boundary.

It checks for invalid paths, paths outside the workspace, and unsafe path resolution involving symbolic links.

### 7.2 Edit validation

Before applying edits, the Workspace validates the requested changes.

Checks include:

- Supported edit structure.
- Valid paths.
- Duplicate or conflicting edits.
- Invalid nested created-file paths.
- Stale original content for updates and deletes.

Stale-content checks help prevent overwriting changes that occurred after an edit was generated.

### 7.3 Application tracking

The Workspace tracks which filesystem operations actually succeeded.

This is important because a multi-file operation can fail after some edits have already been applied.

Rollback must reverse successful operations rather than assuming every requested edit was applied.

### 7.4 Rollback

If an application fails partway through, the Workspace uses the recorded successful operations to reverse the changes it made.

The goal is to avoid leaving a partially modified repository.

### 7.5 Concurrent application

Workspace application is coordinated to prevent overlapping operations from interfering with one another.

This provides controlled behavior when multiple application requests target the same workspace.

## 8. Safety Principles

The modification engine follows these principles:

1. **Validate before modifying.** Invalid or unsupported operations must fail before filesystem application.
2. **Prefer deterministic transformations.** Source changes should use supported AST-aware or framework-specific operations.
3. **Reject ambiguity.** Do not guess when entity resolution or dependency information is insufficient.
4. **Protect entry points.** Operations that could break project startup must be restricted.
5. **Respect repository boundaries.** Changes must remain within the intended workspace.
6. **Detect stale content.** Do not silently overwrite content that no longer matches the expected original state.
7. **Track actual changes.** Rollback must use the operations that really succeeded.
8. **Keep responsibilities separate.** Executors generate edits; the Workspace applies them.

## 9. Testing

The modification engine is tested at multiple levels:

- Individual executor tests.
- Plugin operation tests.
- Workspace validation tests.
- Multi-file application and rollback tests.
- Integration tests covering the Engine, Editor, Planner, and Workspace.

A successful operation should be verified through focused tests and the broader project validation workflow.

## 10. Current Scope and Limitations

The modification engine is functional for its currently supported operations, but it is not a universal source-code transformation engine.

Current limitations include:

- Framework-specific transformations depend on plugin support.
- Generic source updates are restricted.
- Generic file moves have entity, entry-point, and import-resolution restrictions.
- Re-export-only dependencies are not currently discovered by generic move dependency analysis.
- Not every possible import, export, or module-resolution pattern is supported.
- Operation support varies by entity type and plugin.

These restrictions are intentional. Unsupported modifications should fail safely rather than produce uncertain repository changes.

## 11. Future Direction

The modification engine can be extended with additional deterministic operations as repository intelligence and plugin support mature.

Potential future capabilities include:

- More framework-specific transformations.
- Additional language plugins.
- More complete dependency discovery.
- Extract and migrate operations.
- Richer change previews.
- Deeper post-modification validation.

These capabilities should be added only when their safety requirements and acceptance criteria are clear.
