// path: packages/core/src/engine/test-engine.ts

import assert from "node:assert/strict";

import { RepositoryGraph } from "../graph/index.js";
import { createForgeEngine } from "./builder.js";

const graph = new RepositoryGraph();

const engine = createForgeEngine(graph);

// Public API
assert.ok(engine.graph);
assert.equal(typeof engine.plan, "function");
assert.equal(typeof engine.execute, "function");
assert.equal(typeof engine.getComponents, "function");
assert.equal(typeof engine.getDependencies, "function");

console.log("✓ ForgeEngine test passed");