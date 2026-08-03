<!-- path: docs/02-graph-model.md -->

# Forge Graph Model

> The Repository Graph is Forge's central knowledge store. It contains the complete, deterministic representation of a software repository.

---

# Purpose

The Graph Model defines how repository knowledge is organized.

The Repository Graph is the single source of truth used by every subsystem inside Forge.

All higher-level systems—including the Resolver, Repository Intelligence, Analyzer, Planner, and Editor—operate on the graph rather than directly reading source files.

---

# Overview

```
Repository
        │
        ▼
Repository Graph
        │
        ├── Documents
        ├── Symbols
        ├── References
        ├── Entities
        ├── Relationships
        └── Indexes
```

The graph stores repository knowledge.

It does **not** perform analysis or editing.

---

# Responsibilities

The Repository Graph is responsible for:

- storing repository knowledge
- indexing repository knowledge
- exposing deterministic lookup operations
- maintaining relationships between repository objects

The graph is **not** responsible for:

- parsing
- resolving
- analysis
- planning
- editing

---

# Documents

Each document represents one source file.

A document contains the information extracted during parsing.

Examples include:

- imports
- exports
- symbols
- references
- metadata

The graph stores documents exactly once.

---

# Symbols

Symbols belong to documents.

They describe declarations inside a source file.

Examples:

- function
- class
- variable
- interface
- enum

Symbols remain language-specific.

---

# References

References belong to documents.

A reference records the use of a symbol.

Examples:

- function call
- JSX component usage
- variable access

References are syntactic observations.

They become semantic only after resolution.

---

# Entities

Entities represent architectural concepts discovered by plugins.

Examples include:

- Component
- Route
- Model

The graph stores entities independently of symbols.

Multiple symbols may contribute to one entity.

---

# Relationships

Relationships connect knowledge stored inside the graph.

Forge currently supports two categories.

---

## File Relationships

File relationships describe dependencies between documents.

Example:

```
App.tsx

imports

Home.tsx
```

These relationships are independent of framework semantics.

---

## Entity Relationships

Entity relationships describe architectural connections.

Examples include:

- uses
- calls
- renders
- handles

Entity relationships allow Forge to reason about software architecture instead of individual files.

---

# Indexes

The graph maintains indexes to provide deterministic lookup.

Typical indexes include:

- document index
- entity index
- symbol index
- relationship index

Indexes exist only to improve retrieval.

They never introduce additional knowledge.

---

# Graph Construction

The Repository Graph is built in stages.

```
Repository
        │
        ▼
Scanner
        │
        ▼
Documents
        │
        ▼
Parser
        │
        ▼
Symbols
References
Metadata
        │
        ▼
Plugins
        │
        ▼
Entities
        │
        ▼
Relationship Builders
        │
        ▼
Repository Graph
```

Each stage enriches the repository with additional knowledge.

No stage modifies previous knowledge.

---

# Graph Evolution

The Repository Graph is additive.

As Forge evolves, new knowledge should extend the graph rather than replace existing structures.

For example:

```
Today

Documents
Symbols
References
Entities
Relationships

↓

Future

Documents
Symbols
References
Entities
Relationships
Metrics
Ownership
History
Architecture Layers
```

The graph grows by adding new forms of knowledge while preserving existing concepts.

---

# Deterministic Design

Building the same repository twice must always produce the same graph.

The graph must never depend on:

- LLM output
- user interaction
- execution order
- randomness

Deterministic construction ensures every subsystem operates on identical repository knowledge.

---

# Consumers

The Repository Graph is consumed by higher-level systems.

```
Repository Graph
        │
        ├── Resolver
        ├── Repository Intelligence
        ├── Analyzer
        ├── Planner
        ├── Editor
        └── Future Tools
```

Consumers may query the graph but should never redefine repository knowledge.

---

# Design Principles

## Single Source of Truth

The Repository Graph owns repository knowledge.

Knowledge should never be duplicated elsewhere.

---

## Immutable Knowledge

Once constructed, repository knowledge should remain stable.

Higher-level systems derive information from the graph rather than modifying it.

---

## Extensible

New repository concepts should integrate into the graph without changing existing abstractions.

The graph is designed to grow with Forge.

---

# Summary

The Repository Graph is Forge's knowledge backbone.

It stores deterministic repository knowledge, maintains efficient indexes, and provides a stable foundation for every subsystem built on top of it.

Every major capability in Forge begins with the Repository Graph.