// path: packages\core\src\refactor\rename\testRepository.ts

import assert from "node:assert/strict";

import {
  RepositoryGraph
} from "../../graph/index.js";

import { RepositoryIntelligence } from "../../intelligence/index.js";
import type { RenameOperation } from "../../operations/types.js";
import { Resolver } from "../../resolver/index.js";
import { Project } from "../../project/index.js";

import {
  createComponentEntity,
  createGraphNode,
} from "../../testing/fixtures.js";

import { renameSymbolRepository } from "./renameSymbolRepository.js";

const graph = new RepositoryGraph("repo");

const appEntity = createComponentEntity({
  name: "App",
  file: "src/App.tsx",
});

const appNode = createGraphNode(
  "src/App.tsx",
  {
    content: `
export default function App() {
    return null;
}
`,
    entities: [appEntity],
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

const project =
  new Project({
    root: "repo",
    name: "test",
    packageManager: "npm",
    nodeVersion: "unknown",
    entryPoints: [],
    configurationFiles: [],
    metadata: {},
  });

const intelligence =
  new RepositoryIntelligence(
    graph,
    resolver,
    project,

  );

const operation: RenameOperation = {
  kind: "rename",
  entityId: appEntity.id,
  data: {
    newName: "Dashboard",
  },
};

const edits =
  renameSymbolRepository(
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