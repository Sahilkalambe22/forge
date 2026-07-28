// path: packages\core\src\intelligence\test-intelligence.ts

import assert from "node:assert/strict";

import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "./repositoryIntelligence.js";
import { Resolver } from "../resolver/index.js";
import {
  componentEntityId,
  fileRelationshipId,
} from "../graph/utils.js";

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

graph.addNode(
  createGraphNode("src/Button.tsx", {
    entities: [
      createComponentEntity({
        id: componentEntityId(
          "src/Button.tsx",
          "Button",
        ),
        name: "Button",
        file: "src/Button.tsx",
      }),
    ],
  }),
);

graph.addNode(
  createGraphNode("src/Icon.tsx", {
    entities: [
      createComponentEntity({
        id: componentEntityId(
          "src/Icon.tsx",
          "Icon",
        ),
        name: "Icon",
        file: "src/Icon.tsx",
      }),
    ],
  }),
);

// App -> Button
graph.addFileRelationship({
  id: fileRelationshipId(
    "src/App.tsx",
    "src/Button.tsx",
  ),
  type: "imports",
  source: "src/App.tsx",
  target: "src/Button.tsx",
});

// Button -> Icon
graph.addFileRelationship({
  id: fileRelationshipId(
    "src/Button.tsx",
    "src/Icon.tsx",
  ),
  type: "imports",
  source: "src/Button.tsx",
  target: "src/Icon.tsx",
});
const resolver = new Resolver(graph);
const intelligence = new RepositoryIntelligence(graph, resolver);

// ---------------------------------------------------------------------
// Entity Queries
// ---------------------------------------------------------------------

assert.equal(
  intelligence.findEntityById(
    componentEntityId(
      "src/App.tsx",
      "App",
    ),
  )?.name,
  "App",
);

assert.equal(
  intelligence.findEntitiesByType("component").length,
  3,
);

assert.equal(
  intelligence.findEntitiesByFile(
    "src/App.tsx",
  ).length,
  1,
);

assert.equal(
  intelligence.findEntitiesByFile(
    "src/App.tsx",
  )[0]?.name,
  "App",
);

// ---------------------------------------------------------------------
// File Queries
// ---------------------------------------------------------------------

assert.equal(
  intelligence.findFile(
    "src/App.tsx",
  )?.document.file.path,
  "src/App.tsx",
);

assert.equal(
  intelligence.getFileDependencies(
    "src/App.tsx",
  ).length,
  1,
);

assert.equal(
  intelligence.getFileDependencies(
    "src/App.tsx",
  )[0]?.document.file.path,
  "src/Button.tsx",
);

assert.equal(
  intelligence.getFileDependencies(
    "src/Button.tsx",
  )[0]?.document.file.path,
  "src/Icon.tsx",
);

assert.equal(
  intelligence.getFileDependents(
    "src/Icon.tsx",
  ).length,
  1,
);

assert.equal(
  intelligence.getFileDependents(
    "src/Icon.tsx",
  )[0]?.document.file.path,
  "src/Button.tsx",
);

assert.equal(
  intelligence.getFileDependents(
    "src/Button.tsx",
  )[0]?.document.file.path,
  "src/App.tsx",
);

console.log(
  "✓ RepositoryIntelligence tests passed",
);