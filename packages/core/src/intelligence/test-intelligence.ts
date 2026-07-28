// path: packages\core\src\intelligence\test-intelligence.ts

import assert from "node:assert/strict";

import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "./repositoryIntelligence.js";
import { componentEntityId } from "../graph/utils.js";

import {
  createGraphNode,
  createComponentEntity,
} from "../testing/fixtures.js";

const graph = new RepositoryGraph();

graph.addNode(
  createGraphNode("src/App.tsx", {
    entities: [
      createComponentEntity({
        id: componentEntityId(
          "src/App.tsx",
          "App",
        ),
        name: "App",
        file: "src/App.tsx",
      }),
    ],
  }),
);

const search = new RepositoryIntelligence(graph);

assert.equal(
  search.findEntityById(
    componentEntityId(
        "src/App.tsx",
        "App",
    ),
)?.name, "App"
);

assert.equal(
  search.findEntitiesByType("component").length,
  1,
);

assert.equal(
    search.findEntitiesByFile(
        "src/App.tsx",
    ).length,
    1,
);

assert.equal(
    search.findEntitiesByFile(
        "src/App.tsx",
    )[0]?.name,
    "App",
);

console.log("✓ RepositoryIntelligence tests passed");