// path: packages/core/src/search/test-search.ts

import assert from "node:assert/strict";

import { RepositoryGraph } from "../graph/index.js";
import { RepositorySearch } from "./search.js";

import {
  createGraphNode,
  createComponentEntity,
} from "../testing/fixtures.js";

const graph = new RepositoryGraph();

graph.addNode(
  createGraphNode("src/App.tsx", {
    entities: [
      createComponentEntity({
        id: "component:App",
        name: "App",
        file: "src/App.tsx",
      }),
    ],
  }),
);

const search = new RepositorySearch(graph);

assert.equal(
  search.findEntityById("component:App")?.name,
  "App",
);

assert.equal(
  search.findEntitiesByType("component").length,
  1,
);

console.log("✓ RepositorySearch tests passed");