# 05 — Plugin System

> **The Plugin System extends Forge without modifying Forge Core.**
>
> Core defines the architecture.
>
> Plugins contribute framework-specific capabilities.

---

# Purpose

Forge Core is intentionally framework-agnostic.

Core understands concepts such as:

- Repository
- Project
- Repository Graph
- Resolver
- Repository Intelligence
- Planner
- Editor
- Analyzer

Core does **not** understand:

- React
- Express
- Next.js
- Mongoose
- Django
- Spring
- Rust
- Laravel

Those are contributed by plugins.

---

# Design Goals

The Plugin System exists to:

- Extend Forge without modifying Core.
- Allow multiple ecosystems to coexist.
- Keep framework-specific logic outside Core.
- Enable deterministic capability registration.
- Allow future plugins to be installed independently.

---

# Core Principle

Forge Core never contains framework-specific knowledge.

Instead, plugins register capabilities.

Example:

```text
Core
        ▲
        │
Capabilities
        ▲
        │
Plugins
```

---

# Responsibilities

## Core owns

- Repository model
- Project model
- Repository Graph
- Resolver
- Repository Intelligence
- Planner
- Editor
- Workspace
- Plugin API

Core never owns framework logic.

---

## Plugins own

Plugins contribute knowledge about specific ecosystems.

Examples:

MERN Plugin

- React parser
- Express parser
- Mongoose parser
- React entity builders
- Express entity builders
- Mongoose entity builders
- React project detector
- Express project detector
- MERN analyzers

Python Plugin

- Python parser
- Django detector
- FastAPI detector
- Python analyzers

---

# Plugin Lifecycle

Every plugin follows the same lifecycle.

```text
Create

        │

Register

        │

Activate

        │

Provide Capabilities

        │

Used by Forge Core
```

Plugins never directly modify Core.

They only register capabilities.

---

# Plugin Context

Plugins interact with Forge exclusively through PluginContext.

Example:

```ts
context.registerParser(...)

context.registerEntityBuilder(...)

context.registerAnalyzer(...)

context.registerProjectDetector(...)
```

This keeps the extension boundary stable.

Plugins never access internal Core state.

---

# Capability Registration

A plugin may contribute zero or more capabilities.

Example:

```text
Plugin

├── Parser
├── Entity Builder
├── Analyzer
└── Project Detector
```

Every capability is optional.

A plugin may register only parsers.

Another plugin may register only analyzers.

---

# Plugin Discovery

Plugin discovery is **not** the responsibility of Forge Core.

A host application determines which plugins should be active.

Examples of host applications:

- Forge CLI
- Forge VS Code Extension
- Forge Language Server
- Future GUI Application

---

# Plugin Activation

A host application creates the PluginManager.

Example:

```text
Host

        │

PluginManager

        │

Activate Plugins

        │

Extension Registry

        │

Forge Core
```

Core never searches for plugins.

Core never imports plugins.

Core only consumes registered capabilities.

---

# Determining Active Plugins

The host application decides which plugins to activate.

Possible strategies include:

Repository Detection

```text
package.json

↓

React

↓

Activate MERN Plugin
```

User Selection

```text
Create Project

↓

Choose MERN

↓

Activate MERN Plugin
```

Configuration File

```text
forge.config.json

↓

plugins

↓

Activate Plugins
```

Multiple plugins may be active simultaneously.

---

# Repository Construction

Repository construction occurs after plugins are activated.

```text
Host

        │

Activate Plugins

        │

Repository Builder

        │

Repository

        ├── Project
        └── Repository Graph
```

This guarantees that all registered capabilities are available during repository construction.

---

# Dependency Rules

Dependencies always point toward Core.

```text
Plugin

↓

Core
```

Core defines the Plugin API.

Plugins implement the Plugin API.

Host applications compose Core and plugins.

Core never depends on a specific framework.

---

# Future Capabilities

Plugins may eventually contribute:

- Parsers
- Entity Builders
- Relationship Builders
- Project Detectors
- Analyzers
- Editors
- Commands
- Explainers
- Code Generators
- Language Services

New capability types should extend the Plugin API without modifying existing plugins.

---

# Design Principles

- Keep Core framework-agnostic.
- Keep plugins independent.
- Register capabilities instead of modifying Core.
- Allow multiple active plugins.
- Keep plugin activation deterministic.
- Separate plugin discovery from plugin execution.
- Make every capability optional.

---

# Summary

The Plugin System provides Forge's extension mechanism.

Core defines the architecture.

Plugins contribute framework-specific capabilities.

Host applications decide which plugins are active.

Forge Core consumes registered capabilities without knowing which frameworks they represent.