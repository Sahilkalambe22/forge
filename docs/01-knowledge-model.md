<!-- path: docs/01-knowledge-model.md -->

# Forge Knowledge Model

> Forge is a deterministic repository engine that understands software repositories through structured knowledge, not through natural language reasoning.

---

# Purpose

The Knowledge Model defines the concepts Forge understands.

Every feature inside Forge is built on top of this model.

The purpose of this document is to define those concepts and the relationship between them.

This document intentionally describes **architecture**, not implementation.

---

# Overview

Forge understands a repository as a collection of structured knowledge.

```
Repository
│
├── Documents
│
├── Symbols
│
├── References
│
├── Entities
│
├── Relationships
│
└── Repository Intelligence
```

Each concept has a single responsibility.

---

# Repository

A Repository is the root unit of analysis.

It represents a software project.

A Repository owns:

- Documents
- Graph
- Relationships
- Intelligence
- Plugins

Forge always operates on an entire repository rather than isolated files whenever possible.

---

# Document

A Document represents a single source file.

Examples include:

- App.tsx
- user.controller.ts
- package.json

A Document contains parsed information extracted from the source file.

A Document may contain:

- imports
- exports
- symbols
- references
- metadata

A Document does **not** understand architecture.

It only represents information extracted from one file.

---

# Symbol

A Symbol represents a language construct declared inside a document.

Examples include:

- function
- class
- interface
- enum
- variable

Symbols belong to the programming language.

They are not architectural concepts.

A Symbol describes *what exists* inside a document.

---

# Reference

A Reference represents the use of a symbol.

Examples include:

- calling a function
- accessing a variable
- using a component
- referencing a class

References describe *how symbols are used*.

A Reference never owns semantic meaning.

It simply records usage.

---

# Entity

An Entity represents an architectural concept discovered by a plugin.

Unlike Symbols, Entities are not language constructs.

Entities describe concepts that exist within an application's architecture.

Current Entities include:

- Component
- Route
- Model

Future plugins may introduce additional Entity types.

Examples:

- Service
- Controller
- Repository
- View
- API Endpoint

Entities are owned by plugins.

The Forge core never assumes framework-specific architecture.

---

# Relationship

A Relationship connects knowledge inside the repository.

Forge currently maintains two categories of relationships.

## File Relationships

File Relationships connect documents.

Examples:

- imports

## Entity Relationships

Entity Relationships connect architectural entities.

Examples:

- uses
- calls
- renders
- handles

Relationships allow Forge to understand how a repository is structured.

---

# Resolver

The Resolver transforms syntactic information into semantic knowledge.

Its responsibility is to resolve:

```
Reference
        │
        ▼
Symbol
        │
        ▼
Entity
```

The Resolver never edits the repository.

It only resolves connections between existing knowledge.

---

# Repository Graph

The Repository Graph stores all repository knowledge.

It is the source of truth for repository understanding.

The Graph contains:

- Documents
- Symbols
- References
- Entities
- Relationships

The Graph never performs analysis.

Its responsibility is storage and retrieval.

---

# Repository Intelligence

Repository Intelligence is the query layer built on top of the Repository Graph.

All higher-level systems interact with the repository through Repository Intelligence.

Examples include:

- Analyzer
- Planner
- Editor

Repository Intelligence provides semantic queries without exposing graph implementation details.

---

# Plugins

Forge Core understands repositories.

Plugins understand frameworks.

Plugins are responsible for discovering framework-specific entities.

Examples include:

- React Components
- Express Routes
- Mongoose Models

This separation keeps Forge framework-independent.

---

# Design Principles

The Knowledge Model follows these principles.

## Architecture over Syntax

Forge distinguishes architectural concepts from language constructs.

Symbols belong to programming languages.

Entities belong to application architecture.

---

## Single Responsibility

Every concept has exactly one responsibility.

Concepts should never overlap.

---

## Deterministic

Repository knowledge is produced through deterministic analysis.

The same repository always produces the same knowledge graph.

---

## Framework Independence

Forge Core never contains framework-specific logic.

Framework knowledge belongs to plugins.

---

# Summary

The Knowledge Model provides the vocabulary used throughout Forge.

Every subsystem—including parsing, graph construction, analysis, planning, editing, and plugins—builds upon these concepts.

Maintaining a clear separation between Documents, Symbols, References, Entities, Relationships, and Repository Intelligence ensures that Forge remains deterministic, extensible, and framework-independent.