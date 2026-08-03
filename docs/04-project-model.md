# 04 — Project Model

> **The Project Model represents repository-level semantics.**
>
> It answers questions about **what kind of software a repository is**, while the Repository Graph answers **how the source code is connected**.

---

# Purpose

Forge currently understands:

* Files
* Imports
* Exports
* Symbols
* References
* Entities
* Relationships

These describe the **structure** of a repository.

However, they do not describe the **project itself**.

Examples:

* Is this a React application?
* Is this an Express server?
* Where does execution begin?
* Which package manager is used?
* Which configuration files define the project?
* Which runtime is required?

These are **project semantics**, not source-code relationships.

The Project Model exists to represent this information.

---

# Rule 1

The Project Model describes the repository as a whole.

It does **not** describe individual files, symbols, or entities.

---

# Rule 2

The Project Model is immutable after construction.

It is built once during repository construction and then shared by the rest of Forge.

---

# Rule 3

The Project Model contains semantic repository information.

It must never contain AST nodes, parser state, or graph relationships.

---

# Rule 4

The Project Model is framework-agnostic.

Core defines the structure.

Plugins contribute framework-specific knowledge.

---

# Responsibilities

The Project Model owns information such as:

* Repository root
* Package manager
* Node version
* Frameworks
* Build tools
* Entry points
* Configuration files
* Workspace information

It does **not** own:

* Symbols
* References
* AST
* Components
* Routes
* Models
* Dependency relationships

Those belong to other systems.

---

# Relationship to Repository Graph

The Repository Graph answers questions such as:

* Which files import this file?
* Which component references another component?
* Which files participate in a dependency cycle?

The Project Model answers questions such as:

* What framework is this repository using?
* What is the application entry point?
* Which configuration files define the project?
* Which runtime should Forge expect?

These responsibilities are intentionally separate.

---

# Relationship to Repository Intelligence

Repository Intelligence operates on top of both systems.

```text
Project
        │
        │
Repository Graph
        │
        ▼
Repository Intelligence
```

Some intelligence queries require only the graph.

Examples:

* Find dependents
* Find references
* Find unused files

Other queries require project knowledge.

Examples:

* Find application entry points
* Find public application roots
* Detect framework boundaries
* Detect workspace layout

---

# Plugin Extension

Core defines the Project Model.

Plugins extend it.

Example:

React Plugin

* Detect React application
* Detect React entry point
* Detect React configuration

Express Plugin

* Detect server bootstrap
* Detect Express application entry
* Detect Express configuration

Next.js Plugin

* Detect App Router
* Detect Pages Router
* Detect Next configuration

Core never contains framework-specific detection logic.

---

# Build Pipeline

```text
Scanner
        │
        ▼
Repository Metadata
        │
        ▼
Project Builder
        │
        ▼
Project
        │
        ▼
Repository Builder
        │
        ▼
Repository
        │
        ├── Project
        └── Repository Graph
                │
                ▼
            Resolver
                │
                ▼
      Repository Intelligence
```

The Project is constructed before Repository Intelligence.

---

# Repository Composition

The Repository becomes the central model inside Forge.

```text
Repository

├── Project
└── Repository Graph
```

The Project provides repository semantics.

The Repository Graph provides repository structure.

Together they form the complete repository model.

---

# Future Responsibilities

The Project Model is expected to evolve over time.

Potential future capabilities include:

* Workspace detection
* Monorepo detection
* Build system detection
* Test framework detection
* Package export discovery
* Environment discovery
* Deployment configuration discovery

These additions should extend the Project Model without changing its purpose.

---

# Design Principles

* Separate repository semantics from repository structure.
* Keep the Project Model immutable.
* Keep the Project Model framework-agnostic.
* Allow plugins to contribute project knowledge.
* Avoid duplicating information already represented by the Repository Graph.
* Keep project detection deterministic.

---

# Summary

The Project Model represents **what the repository is**.

The Repository Graph represents **how the repository is connected**.

Repository Intelligence combines both layers to answer higher-level questions without mixing project semantics with structural relationships.
