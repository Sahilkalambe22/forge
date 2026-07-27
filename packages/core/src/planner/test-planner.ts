// path: packages/core/src/planner/test-planner.ts

import assert from "node:assert/strict";

import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Planner } from "./planner.js";

import {
  createComponentEntity,
  createGraphNode,
} from "../testing/fixtures.js";

const graph = new RepositoryGraph();

const component = createComponentEntity();

graph.addNode(
  createGraphNode("src/App.tsx", {
    entities: [component],
  }),
);

const search = new RepositoryIntelligence(graph);

const planner = new Planner(search);

const operations = planner.plan({
  intent: "rename",
  target: {
    type: "component",
    name: "App",
  },
  parameters: {
    newName: "Dashboard",
  },
});

assert.equal(operations.length, 1);

const operation = operations[0];

assert.equal(operation.kind, "rename");
assert.equal(operation.entityType, "component");
assert.equal(operation.entityId, component.id);

if (operation.kind === "rename") {
  assert.equal(operation.data.newName, "Dashboard");
}

console.log("✓ Planner tests passed");