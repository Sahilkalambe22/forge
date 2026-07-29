// path: packages\core\src\refactor\react\testRepository.ts

import assert from "node:assert/strict";

import {
  RepositoryGraph,
  componentEntityId,
} from "../../graph/index.js";

import { RepositoryIntelligence } from "../../intelligence/index.js";
import type { RenameOperation } from "../../operations/types.js";
import { Resolver } from "../../resolver/index.js";

import {
  createComponentEntity,
  createGraphNode,
} from "../../testing/fixtures.js";

import { renameComponentRepository } from "./renameComponentRepository.js";

const graph = new RepositoryGraph();

const appNode = createGraphNode(
  "src/App.tsx",
  {
    content: `
export default function App() {
    return null;
}
`,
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
  },
);

const homeNode = createGraphNode(
  "src/Home.tsx",
  {
    content: `
import App from "./App";

export function Home() {
    return <App />;
}
`,
  },
);

graph.addNode(appNode);
graph.addNode(homeNode);

const resolver =
  new Resolver(graph);

const intelligence =
  new RepositoryIntelligence(
    graph,
    resolver,
  );

const operation: RenameOperation = {
  kind: "rename",
  entityType: "component",
  entityId: componentEntityId(
    "src/App.tsx",
    "App",
  ),
  data: {
    newName: "Dashboard",
  },
};

const edits =
  renameComponentRepository(
    operation,
    intelligence,
  );

assert.equal(
  edits.length,
  2,
);

console.log(
  "✓ Repository rename test passed",
);