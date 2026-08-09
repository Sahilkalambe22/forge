<!-- path: docs/03-resolver.md -->

# Forge Resolver

> The Resolver transforms parsed syntax into connected repository knowledge.

---

# Purpose

Parsing extracts information.

Resolution connects that information.

Without the Resolver, Forge only knows what exists.

With the Resolver, Forge understands how repository elements relate to one another.

---

# Overview

```
Repository
        │
        ▼
Parser
        │
        ▼
Symbols
References
        │
        ▼
Resolver
        │
        ▼
Resolved Knowledge
```

The Resolver never parses code.

It never edits code.

It only connects knowledge that already exists.

---

# Why Resolution Exists

Consider the following example.

```tsx
import Button from "./Button";

export default function Home() {
    Button();
}
```

The parser discovers:

```
Symbol
------
Button

Reference
---------
Button
```

However, these are independent pieces of information.

The Resolver determines that:

```
Reference(Button)

↓

Symbol(Button)

↓

Component(Button)
```

This transformation enables semantic analysis.

---

# Responsibilities

The Resolver is responsible for:

- resolving imports
- resolving symbol references
- resolving entities
- resolving repository connections

The Resolver is **not** responsible for:

- parsing
- graph construction
- analysis
- planning
- editing

---

# Resolution Pipeline

```
Reference
        │
        ▼
Symbol
        │
        ▼
Entity
```

Each stage increases semantic understanding.

---

# Import Resolution

The Resolver resolves repository-relative imports.

Example:

```
"./Button"

↓

src/components/Button.tsx
```

External libraries are intentionally excluded.

Examples:

```
react

express

mongoose
```

These are not repository files.

---

# Symbol Resolution

A symbol reference is matched against symbols declared within:

- the current document
- imported repository documents

Successful resolution produces a resolved symbol.

Example:

```
Reference(Button)

↓

Symbol(Button)
```

---

## Resolution Contract v1

Resolver v1 follows the lexical binding established by the parsed AST. It does
not resolve a reference solely because a same-named symbol exists elsewhere.

Resolution proceeds in this order:

1. A local declaration resolves to that exact declaration.
2. A default, named, or aliased relative import resolves through its import binding.
3. A namespace member resolves to the matching exported symbol in its target file.
4. A binding that Forge does not model as a symbol, an external import, or an
   unbound name remains unresolved.

This prevents a local shadow from being mistaken for an import and makes an
unresolved result explicit instead of guessing by name.

---

# Entity Resolution

If the resolved symbol belongs to an architectural entity, the Resolver continues one step further.

```
Symbol(Button)

↓

Component(Button)
```

This allows Forge to reason about architecture instead of syntax.

---

# Resolved Knowledge

The Resolver produces semantic objects rather than modifying the graph.

Examples include:

- Resolved Node
- Resolved Import
- Resolved Reference
- Resolved Entity

These objects are temporary views over repository knowledge.

They are not stored inside the Repository Graph.

---

# Repository Graph vs Resolver

The Repository Graph stores knowledge.

The Resolver connects knowledge.

```
Repository Graph

stores

Documents
Symbols
References
Entities

↓

Resolver

connects

Reference

↓

Symbol

↓

Entity
```

This separation keeps graph construction deterministic while allowing richer semantic reasoning.

---

# Consumers

Resolved knowledge is consumed by higher-level systems.

```
Resolver
        │
        ├── Relationship Builders
        ├── Repository Intelligence
        ├── Analyzer
        ├── Planner
        └── Future Tools
```

Consumers never resolve repository knowledge themselves.

They rely on the Resolver.

---

# Design Principles

## Deterministic

Resolution always produces the same result for the same repository.

---

## Stateless

The Resolver stores no repository knowledge.

It derives semantic connections from the Repository Graph.

---

## Read Only

The Resolver never modifies repository knowledge.

It only produces semantic views.

---

## Reusable

All semantic systems should reuse the Resolver rather than implementing their own resolution logic.

This ensures consistent repository understanding throughout Forge.

---

# Future Evolution

As Forge grows, the Resolver may support additional forms of resolution.

Examples include:

- JSX component resolution
- inheritance resolution
- interface implementation
- route handler resolution
- plugin-defined resolution

These capabilities should extend the Resolver without changing its core responsibility.

---

# Summary

The Resolver bridges the gap between syntax and architecture.

It transforms parser output into semantic knowledge that can be safely reused by every subsystem inside Forge.

By centralizing repository resolution, Forge maintains deterministic behavior while avoiding duplicated semantic logic.
