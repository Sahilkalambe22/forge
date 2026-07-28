// path: packages\core\src\engine\test-engine.ts

import assert from "node:assert/strict";

import { RepositoryGraph } from "../graph/index.js";
import { createForgeEngine } from "./builder.js";

const graph = new RepositoryGraph();

const engine = createForgeEngine(graph);

assert.ok(engine.graph);
assert.ok(engine.intelligence);
assert.ok(engine.analyzer);
assert.ok(engine.planner);
assert.ok(engine.editor);

console.log("✓ ForgeEngine test passed");