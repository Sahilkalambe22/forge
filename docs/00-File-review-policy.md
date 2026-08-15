# Forge File Review Policy

## Purpose

Before modifying any Forge file, the file must be reviewed in the context of the current architecture and surrounding implementation.

The goal is to prevent isolated changes that introduce duplication, violate package responsibilities, or conflict with existing design decisions.

---

## 1. Read Before Modify

Never modify a file based only on the requested change.

Before editing:

1. Read the complete target file.
2. Inspect its imports and exports.
3. Identify the responsibility of the file.
4. Inspect the interfaces/types it depends on.
5. Inspect the callers and consumers when relevant.
6. Check the surrounding package structure.
7. Check existing tests related to the file.

A file should be understood before it is changed.

---

## 2. Check the Architecture First

Every change must be evaluated against:

* `ARCHITECTURE.md`
* relevant files in `docs/`
* package responsibilities
* existing interfaces and public APIs
* established Forge design principles

If the requested implementation conflicts with the architecture, do not silently introduce the conflict.

Explain the conflict and determine whether the architecture or implementation should change.

---

## 3. Search Before Creating

Before creating a new function, type, utility, service, registry, or abstraction:

1. Search the repository for an existing implementation.
2. Search for similar responsibilities.
3. Check whether the capability already belongs to another package.
4. Prefer extending existing functionality over creating duplicates.

**Do not create a new abstraction simply because the required functionality does not exist in the current file.**

First determine where that responsibility belongs.

---

## 4. Respect Package Ownership

Every package must have one clear responsibility.

Before adding code, answer:

> **Which package owns this responsibility?**

If the answer is unclear, stop and review the architecture before implementing.

Do not place functionality in a package merely because that package is convenient.

---

## 5. Follow the Dependency Direction

Prefer the established dependency flow:

```text
Scanner
   ↓
Indexer
   ↓
Loader
   ↓
Parser
   ↓
Symbols / References
   ↓
Graph
   ↓
Resolver
   ↓
Repository Intelligence
   ↓
Analyzer / Planner
   ↓
Operations
   ↓
Editor
   ↓
Tools
```

Higher-level packages should not bypass established abstraction layers without a clear architectural reason.

For example:

```text
Analyzer
    ↓
Repository Intelligence
```

is preferred over:

```text
Analyzer
    ↓
Graph
    ↓
Resolver
    ↓
Symbols
    ↓
References
```

when the required information can already be provided by Repository Intelligence.

---

## 6. Avoid Duplicate Sources of Truth

Before adding stored information, determine whether the information already exists elsewhere.

Forge should maintain a single authoritative source for each piece of repository knowledge.

Do not duplicate:

* entities
* symbols
* references
* relationships
* project metadata
* dependency information
* repository state

Derived views and query APIs are acceptable.

Duplicated ownership is not.

---

## 7. Preserve Public Contracts

Before changing an exported function, type, interface, registry, or API:

1. Search for all consumers.
2. Check tests.
3. Determine whether the change is backward-compatible.
4. Update all affected consumers together.

Do not change a public API based only on the implementation file.

---

## 8. Prefer Existing Patterns

When implementing something new, first identify the closest existing implementation.

Follow established patterns for:

* naming
* file placement
* types
* registries
* builders
* handlers
* error handling
* tests
* exports

New code should look like it belongs in Forge.

---

## 9. Keep Responsibilities Small

Functions should have one clear responsibility.

Avoid adding logic to an existing function merely because it is nearby.

If a function starts handling multiple unrelated concerns, determine whether the responsibility belongs elsewhere.

Prefer:

```text
small function
    ↓
clear responsibility
```

over:

```text
large function
    ↓
multiple responsibilities
```

---

## 10. AST-First Editing

Repository source code must never be modified using regex-based source transformations.

For source-code modifications:

```text
Operation
    ↓
Editor
    ↓
Plugin / Refactor
    ↓
AST transformation
    ↓
File edit
```

Text operations may be appropriate for non-source artifacts where AST-based editing is not applicable.

---

## 11. Review Tests Before Implementation

Before implementing a change:

* inspect existing tests
* identify the expected behavior
* identify edge cases already covered
* determine whether the change requires new tests

After implementation:

1. Run the smallest relevant test first.
2. Run the affected package tests.
3. Run the broader validation suite when appropriate.

A change is not complete merely because TypeScript compiles.

---

## 12. Review Callers and Consumers

A file cannot always be reviewed in isolation.

For behavior changes, inspect:

```text
Target
  ↓
Callers
  ↓
Consumers
  ↓
Tests
```

This is especially important for:

* registries
* interfaces
* query APIs
* builders
* resolvers
* operations
* editor handlers
* plugin APIs

---

## 13. Do Not Over-Engineer

Use the simplest implementation that satisfies the current requirement.

Avoid introducing:

* unnecessary abstractions
* speculative interfaces
* unused extension points
* unnecessary classes
* premature plugin mechanisms
* unnecessary dependencies

Follow:

> **KISS + YAGNI**

Build the capability that Forge needs now while keeping the architecture extensible where extension is already part of the design.

---

## 14. Do Not Expand Scope Silently

A requested change should not become an opportunity to refactor unrelated code.

If unrelated issues are discovered:

* mention them
* determine whether they block the current change
* defer them unless they are necessary

Avoid opportunistic refactoring.

---

## 15. Preserve Existing Behavior

Unless the change explicitly requires otherwise:

* existing behavior must remain unchanged
* existing tests should continue to pass
* public APIs should remain stable
* unrelated packages should not be affected

When behavior intentionally changes, document the reason.

---

## 16. Validate Architecture After Changes

After implementation, review the change again.

Ask:

1. Does the code belong in this package?
2. Did it introduce duplication?
3. Did it create a second source of truth?
4. Did it bypass an existing abstraction?
5. Did it introduce unnecessary coupling?
6. Does it preserve the dependency direction?
7. Does it follow the plugin boundary?
8. Are tests present for the new behavior?
9. Is the implementation simpler than the alternatives?

---

## 17. Required Review Order

For significant changes, follow this order:

```text
1. Architecture
      ↓
2. Package responsibility
      ↓
3. Existing implementation
      ↓
4. Types / interfaces
      ↓
5. Callers / consumers
      ↓
6. Tests
      ↓
7. Implementation
      ↓
8. Tests
      ↓
9. Architecture re-check
```

This order should be followed before declaring a feature complete.

---

## 18. Definition of Done

A Forge change is considered complete only when:

* [ ] The correct package owns the responsibility.
* [ ] Existing implementations were checked before adding new code.
* [ ] No unnecessary duplication was introduced.
* [ ] Public contracts remain valid or were intentionally updated.
* [ ] Existing behavior is preserved unless intentionally changed.
* [ ] Relevant tests were added or updated.
* [ ] Relevant tests pass.
* [ ] The implementation follows Forge architecture.
* [ ] No unnecessary abstraction or dependency was introduced.
* [ ] The final change was reviewed against the architecture again.

---

## Core Rule

The most important rule is:

> **Never implement a file in isolation. Understand its responsibility, its dependencies, its consumers, and its place in the Forge architecture before changing it.**
