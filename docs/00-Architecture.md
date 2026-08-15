# Forge Architecture

> **Forge is a deterministic, plugin-driven repository engine that understands, plans, and safely modifies software projects across multiple languages and frameworks.**

The package structure is considered stable. New top-level packages should only be introduced when an existing package cannot reasonably own the new responsibility.

---

# Architecture Rules

## Rule 1

Forge is a repository-aware coding engine, not an LLM, compiler, IDE, or framework.

---

## Rule 2

The LLM never reads the repository directly. It is used only for reasoning and planning.

---

## Rule 3

Repository understanding is deterministic and owned entirely by Forge.

---

## Rule 4

Users describe **what** they want; Forge determines **how** to implement it using repository intelligence.

---

## Rule 5

Every package owns exactly one responsibility.

---

## Rule 6

Every package must support at least one Forge command or one core engine capability.

---

## Rule 7

Never duplicate repository information. Every piece of repository knowledge should have a single source of truth.

---

## Rule 8

Use AST for edits, never regex.

---

## Rule 9

The planner consumes Repository Intelligence, never raw ASTs or repository files.

---

## Rule 10

Repository knowledge should be language-agnostic whenever possible.

---

## Rule 11

Prefer composition over inheritance.

---

## Rule 12

If TypeScript or the standard library already solves the problem, don't reimplement it.

---

## Rule 13

The repository engine is the product. The CLI, interactive terminal, editor extensions, and future integrations are clients of the engine.

---

## Rule 14

Every repository modification must be deterministic, reviewable, and safe before it is applied.

---

## Rule 15

Repository intelligence should persist across commands whenever possible so Forge does not repeatedly rediscover the same project context.

---

## Rule 16

Repository operations should avoid invoking an LLM unless reasoning or planning is genuinely required.

---

## Rule 17

Natural language is the primary interface. Users are not expected to know implementation details or Forge commands to describe what they want to build.

---

## Rule 18

Design every feature around the question:

> **"Does this improve Forge's understanding, planning, or safe modification of repositories?"**

If not, it likely belongs in a client or should not be added.

---

# High-Level Architecture

```
                    User
                      │
                      ▼
             Natural Language
                      │
                      ▼
                  Planner
                      │
                      ▼
         Repository Intelligence
                      │
                      ▼
            Repository Graph
        ┌─────────────┼─────────────┐
        ▼             ▼             ▼
     Symbols      References     Entities
        ▲             ▲             ▲
        └─────────────┼─────────────┘
                      │
                      ▼
                   Parser
                      │
                      ▼
              Repository Loader
                      │
                      ▼
                 Repository Files
```

Repository modification is handled independently:

```
Planner
    │
    ▼
Operations
    │
    ▼
Editor
    │
    ▼
AST Refactor Engine
    │
    ▼
File Edits
```

---

# Core Philosophy

Forge separates repository understanding from reasoning.

The repository is understood deterministically through parsing, indexing, graph construction, symbols, references, and entities.

The LLM never discovers repository structure itself.

Instead, the LLM receives structured information produced by Forge and reasons about that information.

This makes repository understanding:

* deterministic
* reproducible
* testable
* independent of model behavior

---

# Repository Understanding Pipeline

Repository understanding always follows the same deterministic pipeline.

```
Scanner
    │
    ▼
Indexer
    │
    ▼
Loader
    │
    ▼
Parser
    │
    ▼
Symbols
References
Entities
    │
    ▼
Repository Graph
    │
    ▼
Repository Intelligence
```

Each stage owns exactly one responsibility.

---

# Repository Graph

Repository Graph is the canonical representation of the repository.

It stores:

* files
* parsed documents
* symbols
* references
* entities
* file relationships
* entity relationships

The graph owns repository data.

It does not perform planning or analysis.

---

# Repository Intelligence

Repository Intelligence is Forge's repository query layer.

Higher-level engine components obtain repository information through Repository Intelligence instead of implementing their own repository traversal logic.

Typical responsibilities include:

* locating entities
* locating files
* finding relationships
* resolving dependencies
* exposing repository queries to higher layers

Repository Intelligence does not modify the repository.

It only answers questions about it.

---

# Analyzer

Analyzer derives higher-level insights from repository knowledge.

It builds on Repository Intelligence rather than duplicating repository traversal.

Examples include:

* dependency analysis
* component analysis
* route analysis
* future architecture analysis
* dead code analysis
* circular dependency analysis

Analyzer answers questions such as:

* Which components are unused?
* Which files are dependency roots?
* Which routes are unreachable?

Analyzer does not own repository data.

---

# Planner

The planner converts user intent into deterministic repository operations.

Example:

User:

> Rename the Button component to PrimaryButton

Planner:

```
RenameOperation
```

The planner never:

* parses files
* reads ASTs
* walks the repository

Instead, it consumes Repository Intelligence.

---

# Operations

Operations are deterministic descriptions of repository modifications.

Examples:

* Rename
* Create
* Delete
* Move
* Update

Operations contain intent only.

They do not contain editing logic.

---

# Editor

The Editor executes repository operations.

Responsibilities include:

* validating operations
* selecting the correct adapter
* invoking AST refactors
* producing deterministic file edits

The Editor never performs text-based modifications.

All edits are AST-based.

---

# Refactor Engine

The Refactor package performs language-specific AST transformations.

Examples include:

React

* rename component
* rename imports
* rename exports
* rename references

Express

* rename route
* rename controller
* update route paths

Mongoose

* rename model
* rename schema
* rename collection

Every transformation operates directly on ASTs.

---

# Package Responsibilities

## scanner

Discovers repository metadata.

---

## indexer

Collects repository files.

---

## loader

Loads repository documents.

---

## parser

Produces ASTs and language metadata.

---

## symbols

Extracts declarations.

---

## references

Extracts code references.

---

## graph

Builds the repository graph.

---

## intelligence

Provides repository queries.

---

## analyzer

Produces higher-level repository analysis.

---

## planner

Converts user intent into operations.

---

## operations

Defines repository operations.

---

## editor

Executes repository operations.

---

## refactor

Performs deterministic AST transformations.

---

## cli

Client for interacting with the engine.

---

# Design Principles

Forge is built around a few simple principles.

* Repository knowledge is discovered once.
* Repository knowledge has a single source of truth.
* Planning is separated from execution.
* Understanding is separated from reasoning.
* ASTs are the only source of repository modification.
* High-level packages consume repository intelligence rather than repository internals.
* Every package has one clear responsibility.

---

# Long-Term Vision

Forge is designed as a reusable repository engine.

The CLI is only one client.

Future clients may include:

* terminal interfaces
* IDE extensions
* web applications
* automation systems
* CI/CD integrations
* AI assistants

All clients interact with the same deterministic engine.

The engine—not the interface—is Forge's primary product.
