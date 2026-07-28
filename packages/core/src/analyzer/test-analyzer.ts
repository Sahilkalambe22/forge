// packages/core/src/analyzer/test-analyzer.ts

import assert from "node:assert/strict";

import { Analyzer } from "./analyzer.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Resolver } from "../resolver/index.js";
import {
    RepositoryGraph,
    fileRelationshipId,
} from "../graph/index.js";

import {
    createComponentEntity,
    createGraphNode,
} from "../testing/index.js";

const graph = new RepositoryGraph();

graph.addNode(
    createGraphNode("src/App.tsx", {
        entities: [
            createComponentEntity({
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
                name: "Button",
                file: "src/Button.tsx",
            }),
        ],
    }),
);

// App imports Button
graph.addFileRelationship({
    id: fileRelationshipId(
        "src/App.tsx",
        "src/Button.tsx",
    ),
    type: "imports",
    source: "src/App.tsx",
    target: "src/Button.tsx",
});

const resolver =
    new Resolver(graph);

const intelligence =
    new RepositoryIntelligence(
        graph,
        resolver,
    );

const analyzer =
    new Analyzer(intelligence);

// --------------------------------------------------
// Component Analyzer
// --------------------------------------------------

assert.deepEqual(
    analyzer.components.getComponents(),
    [
        {
            name: "App",
            path: "src/App.tsx",
        },
        {
            name: "Button",
            path: "src/Button.tsx",
        },
    ],
);

// --------------------------------------------------
// Dependency Analyzer
// --------------------------------------------------

assert.deepEqual(
    analyzer.dependencies.getDependencies(
        "src/App.tsx",
    ),
    ["src/Button.tsx"],
);

assert.deepEqual(
    analyzer.dependencies.getDependencies(
        "src/Button.tsx",
    ),
    [],
);

assert.deepEqual(
    analyzer.dependencies.getDependents(
        "src/Button.tsx",
    ),
    ["src/App.tsx"],
);

assert.deepEqual(
    analyzer.dependencies.getDependents(
        "src/App.tsx",
    ),
    [],
);

assert.deepEqual(
    analyzer.dependencies.findRoots(),
    ["src/App.tsx"],
);

assert.deepEqual(
    analyzer.dependencies.findLeaves(),
    ["src/Button.tsx"],
);

console.log("✓ Analyzer facade test passed");