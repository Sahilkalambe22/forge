# Forge

**A repository-aware engineering platform built around deterministic repository intelligence and safe code transformations.**

Forge understands software repositories, analyzes their structure, plans changes, and applies modifications through a deterministic engine.

The architecture separates repository understanding from AI reasoning:

- **Forge owns repository knowledge.**
- **Planners determine what changes should happen.**
- **Forge executes those changes through controlled operations.**

The first officially supported ecosystem is MERN (MongoDB, Express, React, Node.js). The core architecture is designed to support additional ecosystems through plugins.

## Core Philosophy

Forge is not an IDE, chatbot, or LLM.

It is a repository engine that provides the foundation for repository-aware engineering workflows.

Its core responsibilities are:

- Discover and index repository files.
- Parse source code and extract symbols, references, and entities.
- Build a repository graph.
- Resolve imports and references.
- Provide structured repository intelligence.
- Analyze repository structure and identify issues.
- Plan deterministic repository operations.
- Apply safe, reviewable modifications.
- Validate modified repositories.

Repository understanding and modification remain deterministic. An LLM can be used as a planner without becoming the source of repository knowledge.

## Architecture

```text
                    User
                      |
                      v
                 Forge CLI
                      |
                      v
                   Planner
                      |
                      v
                 Forge Engine
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
     Repository   Operations   Analysis
   Intelligence       |           |
          |           v           |
          |         Editor        |
          |           |           |
          |           v           |
          |        Workspace      |
          |           |           |
          +-----------+-----------+
                      |
                      v
                  Repository
```

Repository understanding is built through a deterministic pipeline:

```text
Repository
    |
    v
  Scanner
    |
    v
  Indexer
    |
    v
  Loader
    |
    v
  Parser
    |
    +------ Symbols
    |
    +------ References
    |
    +------ Entities
    |
    v
Repository Graph
    |
    v
Repository Intelligence
```

## Current Capabilities

| Area | Capability |
|---|---|
| Repository discovery | File scanning and indexing |
| Project model | Project and framework detection |
| Parsing | AST-based source parsing |
| Knowledge model | Symbols, references, and entities |
| Graph | File and entity relationships |
| Resolver | Import and reference resolution |
| Intelligence | Entity, file, dependency, and reference queries |
| Analysis | Unused files, unused exports, and dead-code analysis |
| Plugins | Plugin registration and framework-specific capabilities |
| Planning | Deterministic operation planning |
| Editing | Create, update, delete, move, and rename execution |
| Refactoring | Supported AST-based transformations |
| Workspace | File edit validation, application, and rollback |
| CLI | Scan, analyze, plan, and apply workflows |

The MERN plugin currently provides framework-specific parsing and operations for supported React, Express, and Mongoose entities.

These capabilities are still evolving. The table describes implemented foundations, not complete support for every possible project structure or operation.

## Technology

- TypeScript
- Node.js
- Babel Parser
- Vitest
- Commander
- MERN plugin architecture

## Project Structure

```text
forge/
├── ├── docs/
│   ├── 00-Architecture.md
│   ├── 00-File-review-policy.md
│   ├── 01-knowledge-model.md
│   ├── 02-graph-model.md
│   ├── 03-resolver.md
│   ├── 04-project-model.md
│   ├── 05-plugin-system.md
│   ├── 06-design-partner-pilot.md
│   ├── 07-modification-engine.md
│   └── 08-cli-workflow.md
│
├── packages/
│   ├── cli/
│   └── core/
│       └── src/
│           ├── analyzer/
│           ├── editor/
│           ├── engine/
│           ├── graph/
│           ├── indexer/
│           ├── intelligence/
│           ├── loader/
│           ├── operations/
│           ├── parser/
│           ├── planner/
│           ├── pluginManager/
│           ├── project/
│           ├── references/
│           ├── resolver/
│           ├── scanner/
│           ├── symbols/
│           └── workspace/
│
├── tests/
├── package.json
└── tsconfig.json
```

## Getting Started

Install dependencies:

```bash
npm install
```

Run the CLI:

```bash
npm run dev -- --help
```

## CLI Commands

### Scan a repository

```bash
npm run dev -- scan
```

### Analyze a repository

```bash
npm run dev -- analyze
```

### Plan a change

```bash
npm run dev -- plan "your request"
```

### Apply a change

```bash
npm run dev -- apply "your request"
```

Apply supports interactive confirmation by default.

To skip the confirmation prompt:

```bash
npm run dev -- apply "your request" --yes
```

See [CLI Workflow](docs/08-cli-workflow.md) for details.

## Modification Safety

Forge does not treat source-code modifications as unrestricted text replacements.

The modification pipeline uses:

1. Operation validation.
2. Repository intelligence checks.
3. Language-aware transformations where supported.
4. FileEdit generation.
5. Workspace validation.
6. Controlled file application.
7. Rollback when an application fails.

Source-code updates require supported AST-based operations. Generic file-content updates are restricted to non-source files.

See [Modification Engine](docs/07-modification-engine.md).

## Documentation

| Document | Description |
|---|---|
| [Knowledge Model](docs/01-knowledge-model.md) | Repository knowledge representation |
| [Graph Model](docs/02-graph-model.md) | Repository graph and relationships |
| [Resolver](docs/03-resolver.md) | Import and reference resolution |
| [Project Model](docs/04-project-model.md) | Project detection and metadata |
| [Modification Engine](docs/05-modification-engine.md) | Editing, operations, and workspace safety |
| [CLI Workflow](docs/06-cli-workflow.md) | CLI commands and execution workflow |

## Current Development Status

Forge is being developed in stages:

| Stage | Focus | Status |
|---|---|---|
| Stage 1 | Repository discovery | Complete |
| Stage 2 | Repository intelligence | Core implementation complete |
| Stage 3 | Planning and operations | Foundation implemented |
| Stage 4 | Repository modification engine | Core implementation and safety audit complete |
| Stage 5 | Developer workflows | Main CLI workflow implemented |
| Stage 6 | Reliability and validation | In progress |
| Stage 7 | Intelligent coding agent | Planned |
| Stage 8 | Product maturity | Planned |

Stage completion does not imply that every possible framework, language, or workflow is supported.

## Current Limitations

- MERN is the first supported ecosystem; broader framework support is not yet implemented.
- Generic source-code updates are intentionally restricted. Supported source modifications use framework or AST-aware operations.
- Generic file moves have restrictions, including multi-entity and entry-point protections.
- Re-export-only dependencies are not currently discovered by generic move dependency analysis.
- CLI natural-language request parsing supports a limited set of operations.
- Change previews currently provide compact, single-hunk unified-style output rather than a complete multi-hunk diff implementation.
- Build, test, and type-check validation depends on scripts available in the target repository.

These limitations will be addressed as the relevant capabilities mature.

## Long-Term Direction

The long-term goal is to make Forge a repository-aware engineering platform that can:

- Understand and explain repository architecture.
- Analyze dependencies and architectural issues.
- Perform safe repository-wide modifications.
- Orchestrate development and validation tools.
- Support multiple language and framework plugins.
- Accept interchangeable AI planners.

The deterministic repository engine remains the foundation. AI planning, additional integrations, and broader ecosystem support will build on top of it.
