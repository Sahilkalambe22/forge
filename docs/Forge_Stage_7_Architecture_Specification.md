# Forge --- Stage 7 Architecture Specification

**Status:** Architecture decisions finalized\
**Stage:** 7 --- Intelligent Coding Agent\
**Baseline:** Stages 1--6 completed\
**Initial implementation milestone:** 7.1 --- LLM Integration Boundary
and Provider Architecture\
**Working branch:** `AI`

------------------------------------------------------------------------

## 1. Purpose

Stage 7 introduces natural-language, repository-aware coding workflows
to Forge.

A developer should be able to describe a feature or change in natural
language. Forge should understand the request, inspect the actual
repository, prepare a structured plan, obtain approval, execute the
approved work through its existing deterministic architecture, validate
the result, and recover from failures without unnecessarily repeating
successful work.

This is a product-development stage built on the completed repository
discovery, repository intelligence, planning, modification, developer
workflow, and reliability foundations from Stages 1--6.

## 2. Core architectural principle

**The LLM reasons and proposes. Forge understands the repository,
validates proposals, controls execution, and verifies changes.**

The LLM is not the source of truth about repository contents and is not
an execution engine.

Forge remains responsible for: - Repository discovery and repository
facts. - Resolving entities and validating targets. - Selecting and
executing supported operations. - Enforcing approved scope. - Generating
controlled file edits. - Applying changes through Workspace. -
Refreshing and validating repository state. - Tracking execution,
recovery, and persistence.

## 3. Goals

Stage 7 will provide:

1.  LLM integration through a provider-independent boundary.
2.  Natural-language intent understanding.
3.  Context-aware and iterative repository inspection.
4.  Structured plans with task decomposition and dependencies.
5.  Versioned developer approval and scope enforcement.
6.  Multi-task execution through existing Forge capabilities.
7.  Controlled source-code generation and modification.
8.  Progressive validation.
9.  Bounded failure diagnosis and repair.
10. Persistent plans, approvals, task statuses, and generated artifacts.
11. Repository-aware explanations and separate proactive
    recommendations.
12. A developer workflow that asks questions when genuinely necessary
    and reports progress during execution.

## 4. Non-goals and safety boundaries

The LLM must not: - Read or write the repository directly. - Invoke
Editor, Workspace, or executable Operations directly. - Bypass
deterministic Planner and Forge validation. - Invent repository
entities, dependencies, or file contents as facts. - Modify files
outside the approved scope. - Silently add features or expand the
requested work. - Continue inspection or repair without configured
limits. - Treat its own generated output as validated repository state.

Any material change to an approved plan requires a new plan version and
renewed approval.

## 5. Agreed architecture decisions

The following decisions are finalized and form the Stage 7 design
baseline.

  -----------------------------------------------------------------------
  \#                      Area                    Decision
  ----------------------- ----------------------- -----------------------
  1                       LLM response contract   Structured response
                                                  only.

  2                       Task decomposition      LLM proposes task
                                                  decomposition; Forge
                                                  validates it.

  3                       Repository inspection   Fixed queries
                                                  initially, with
                                                  extensible structured
                                                  queries.

  4                       Inspection limits       Configurable limits for
                                                  rounds, query count,
                                                  and context size.

  5                       Source modification     Hybrid AST
                                                  transformations and
                                                  validated complete-file
                                                  replacement.

  6                       Code validation         Progressive validation
                                                  based on the change.

  7                       Failure recovery        Bounded automatic
                                                  repair, followed by
                                                  developer intervention
                                                  when needed.

  8                       Provider architecture   Provider-independent
                                                  interface; implement
                                                  one provider initially.

  9                       Persistence             Persist plans,
                                                  approvals, task
                                                  statuses, and generated
                                                  artifacts.

  10                      Recommendations         Keep proactive
                                                  recommendations
                                                  separate; never
                                                  silently expand scope.

  11                      Repository conventions  Follow existing
                                                  conventions; justify
                                                  deviations and obtain
                                                  approval.

  12                      Developer interaction   Explain the plan,
                                                  clarify genuine
                                                  ambiguity, obtain
                                                  approval, execute, and
                                                  report progress.
  -----------------------------------------------------------------------

## 6. High-level architecture

``` text
Developer Request
       |
       v
AI Planning Layer <------> LLM Provider
       |
       v
Repository Inspection Requests
       |
       v
Forge Repository Intelligence
       |
       v
Structured AI Plan
       |
       v
AI Plan Validation
       |
       v
Versioned Approval
       |
       v
Execution Orchestrator
       |
       +------> Deterministic Planner
       |                 |
       |                 v
       |               Editor
       |                 |
       |                 v
       |              Workspace
       |
       v
Progressive Validation
       |
       +------> Recovery / Repair
       |
       v
Final Report
```

The AI Planning Layer communicates with the model through the provider
boundary. Repository inspection is performed by Forge. The execution
orchestrator coordinates existing deterministic components rather than
replacing them.

## 7. Component responsibilities

### 7.1 LLM Provider boundary

Responsibilities: - Send structured requests to a configured model
provider. - Receive structured model responses. - Normalize
provider-specific response and error behavior. - Keep provider-specific
SDK and API details behind the boundary.

The interface must be provider-independent. The first implementation
will support one provider. Multiple providers are not an initial
requirement.

The provider boundary does not decide repository facts, validate plans,
or execute changes.

### 7.2 AI Planning Layer

Responsibilities: - Interpret the developer's natural-language
request. - Identify intent and genuine ambiguities. - Request additional
repository information. - Propose task decomposition and dependencies. -
Generate structured plan proposals and code artifacts when requested.

Its output is untrusted input until Forge validates it.

### 7.3 Repository Inspection

The model may request information through supported structured
inspection requests.

Forge: - Validates each request. - Executes it through Repository
Intelligence or another approved repository capability. - Returns actual
results with enough provenance to distinguish repository facts from
model assumptions.

The first implementation uses a fixed query catalogue. The design should
allow additional structured query types without exposing arbitrary
filesystem access.

Inspection rounds, query count, and context size are configurable and
bounded.

### 7.4 AI Plan validation

Forge validates: - Response and plan structure. - Supported task
types. - Task identifiers and uniqueness. - Dependency references and
dependency cycles. - Task ordering constraints. - Repository targets and
entity resolution. - Expected file paths and change types. - Task scope
and intended changes. - Generated artifacts and applicable
language/framework validation. - Compatibility with existing Planner and
registered extensions.

The LLM proposes; Forge determines whether the proposal is valid and
executable.

### 7.5 Approval management

Approval applies to a specific plan version.

The approved scope includes: - Task descriptions. - Task dependencies. -
Expected file paths. - Expected change types (create, update, move,
delete, as applicable). - Intended changes. - Relevant generated
artifacts or artifact versions.

A material change to task scope, expected files, dependencies, or
intended work creates a revised plan version and requires renewed
approval.

Approval enforcement must exist at the execution boundary, not only in
the CLI or user interface.

### 7.6 Execution orchestrator

Responsibilities: - Execute tasks in dependency order. - Initially
execute sequentially. - Track task states and progress. - Route each
task through the deterministic Planner and Editor. - Group all file
edits for one task into a single Workspace application. - Validate the
task before marking it complete. - Prevent dependent tasks from running
before prerequisites succeed. - Preserve successful tasks when a later
task fails. - Persist progress and support resumption.

The orchestrator coordinates existing components. It does not duplicate
Planner, Editor, or Workspace responsibilities.

### 7.7 Deterministic Planner, Editor, and Workspace

The existing components remain the authority for repository
modifications: - Planner converts validated structured tasks into Forge
Operations. - Editor resolves and executes supported Operations to
produce controlled FileEdits. - Workspace validates and applies
FileEdits and performs its existing recovery behavior.

The LLM does not create trusted executable Operations.

### 7.8 Progressive validation

Validation depth depends on the change.

Every task receives baseline checks appropriate to its operation,
including scope and edit integrity. Additional checks may include: -
Language syntax and parsing. - Import/export consistency. - Symbol and
reference resolution. - Framework-specific conventions. - Dependency
compatibility. - Relevant diagnostics and tests.

Validation should be proportionate to the change; a CSS-only task should
not automatically require the same checks as a backend authentication
task.

### 7.9 Failure recovery

When a task fails: 1. Preserve previously completed tasks. 2. Record the
failed task and its diagnostics. 3. Determine whether the current task's
Workspace batch was fully applied or whether recovery was incomplete. 4.
Provide relevant failure context to the AI Planning Layer. 5. Request a
correction proposal. 6. Validate the correction against the approved
scope. 7. Retry within configured limits. 8. Require renewed approval if
the correction materially changes the approved plan. 9. Ask the
developer for intervention when safe recovery is not possible.

Workspace rollback is best-effort. Recovery failures must be surfaced
explicitly; Forge must not claim the repository is restored when it
cannot verify that state.

### 7.10 Persistence and resumption

Persist enough information to resume safely: - Plan identity and
version. - Approval state and approved scope. - Task definitions and
dependencies. - Task statuses and execution results. - Generated
artifacts and their association with tasks. - Relevant diagnostics and
recovery state.

Before resuming, Forge must verify that the current repository state is
compatible with the saved execution state. Persisted context is not a
substitute for inspecting the current repository.

### 7.11 Developer interaction

The workflow should: - Explain the proposed work. - Ask focused
questions when intent is genuinely ambiguous. - Present the plan and
expected scope for approval. - Report task progress and failures. -
Explain deviations and request approval when necessary. - Present
proactive recommendations separately from requested work.

## 8. End-to-end workflow

The default workflow is:

``` text
Understand
   -> Inspect
   -> Plan
   -> Validate Plan
   -> Review
   -> Approve
   -> Execute
   -> Validate
   -> Report
```

Detailed behavior:

1.  Receive the developer request.
2.  Interpret the request and identify ambiguity.
3.  Provide initial repository context.
4.  Allow bounded iterative inspection through Forge-controlled queries.
5.  Produce a structured plan proposal.
6.  Validate the plan, task graph, targets, and expected scope.
7.  Present the plan and expected changes to the developer.
8.  Record approval for the exact plan version.
9.  Execute tasks in dependency order.
10. For each task, generate and validate its changes, then apply the
    task's file edits as one Workspace batch.
11. Run applicable post-change validation.
12. Recover from failures within configured limits.
13. Persist progress and final state.
14. Report completed, failed, blocked, and recommended work.

## 9. Task-level execution model

A task is an independently meaningful unit of work with: - A clear
objective. - Explicit dependencies. - Declared expected file changes. -
A defined validation requirement. - A bounded set of changes that can be
applied together.

All FileEdits belonging to one task are submitted to Workspace as one
batch.

A successful task remains completed if a later task fails. A failed task
does not automatically undo unrelated successful tasks. Dependencies
block downstream tasks until prerequisites succeed.

Initial execution is sequential. Parallel execution is deferred until
there is a demonstrated need and safe conflict handling.

## 10. Source generation and modification

Stage 7 supports two controlled approaches:

### AST transformations

Use AST-based operations for targeted structural changes where existing
Forge capabilities and language plugins support them.

### Validated complete-file replacement

For larger changes, the model may propose complete file content. Forge
must: 1. Resolve the target through repository-aware mechanisms. 2.
Confirm the target is within approved scope. 3. Verify the source
snapshot has not changed unexpectedly. 4. Parse and validate generated
source using the appropriate parser. 5. Apply applicable structural and
policy checks. 6. Construct its own controlled FileEdit. 7. Apply
through Workspace.

Creating a new source file is distinct from replacing an existing source
file. Neither path allows the model to write directly to disk.

## 11. Plan changes and scope enforcement

The approved plan is the authority for execution scope.

Examples of changes that require a revised plan and renewed approval: -
Adding an undeclared file. - Modifying an unrelated file. - Changing a
task's intended behavior materially. - Adding a new task or changing
dependencies in a way that changes the approved work. - Introducing a
new framework, dependency, or architectural approach outside the
approved scope.

Implementation should use a stable plan identity and version, with an
integrity mechanism suitable for detecting changes to the approved
content. The exact representation is an implementation decision for the
relevant milestone.

## 12. Configuration and bounded behavior

The following should be configurable policies rather than hard-coded
architectural limits: - Maximum inspection rounds. - Maximum inspection
queries. - Maximum context size. - Maximum automatic repair attempts. -
Provider/model configuration and request timeouts. - Validation policy
and depth where appropriate.

Safe defaults should be chosen during implementation. Configuration must
remain simple and should not expose unnecessary knobs before they are
needed.

## 13. Implementation milestones

The following is the agreed proposed implementation sequence. Milestone
boundaries may be refined after inspecting the current code, without
changing the architectural decisions above.

  Milestone   Scope
  ----------- ----------------------------------------------------
  7.1         LLM integration boundary and provider architecture
  7.2         Structured AI response contracts
  7.3         AI Planning Layer and intent understanding
  7.4         Iterative repository inspection
  7.5         AI Plan model, decomposition, and validation
  7.6         Approval and plan version management
  7.7         Execution orchestration and task-level execution
  7.8         Source generation and progressive validation
  7.9         Failure recovery and persistent resumption
  7.10        Developer interaction and end-to-end integration

### Milestone 7.1 --- Initial scope

The first milestone should establish only the provider boundary and its
architecture: - Inspect existing package structure and exports. - Check
whether an AI/LLM boundary already exists. - Define the smallest
provider-independent request/response contract needed for model
communication. - Define provider error and configuration boundaries. -
Select one initial provider. - Keep provider SDK usage isolated. - Add
focused tests for the boundary using a fake/mock provider. - Avoid
implementing task planning, repository inspection, approval, or
execution orchestration prematurely.

Do not add a provider SDK or create abstractions until the existing
repository has been inspected and the contract is agreed.

## 14. Engineering rules

-   Inspect actual source before proposing code changes.
-   Reuse existing Forge capabilities and extension points.
-   Prefer the simplest working design.
-   Avoid speculative abstractions and unnecessary dependencies.
-   Keep functions small and responsibilities clear.
-   Preserve TypeScript conventions and existing import conventions,
    including `.js` extensions where used.
-   Implement incrementally.
-   Run focused tests and type checks after changes.
-   Do not claim local files or tests have been changed or run unless
    they actually have.
-   The developer runs local commands and provides results for review.

## 15. Completion criteria for Stage 7

Stage 7 is complete when a developer can submit a natural-language
feature request and Forge can, within its supported scope:

1.  Understand the request and clarify genuine ambiguity.
2.  Inspect the real repository through controlled queries.
3.  Produce a validated, dependency-aware structured plan.
4.  Present expected changes and obtain version-specific approval.
5.  Execute tasks through existing deterministic Forge components.
6.  Generate and safely apply source changes within approved scope.
7.  Validate the resulting repository state.
8.  Recover from bounded failures without repeating successful work
    unnecessarily.
9.  Persist and safely resume interrupted work.
10. Explain what it did, what failed, and what remains.

------------------------------------------------------------------------

**Architecture status:** Decisions finalized; implementation has not
started under this specification.\
**Next action:** Inspect the current `AI` branch and package structure
for milestone 7.1, then agree on the smallest provider boundary before
adding dependencies or code.
