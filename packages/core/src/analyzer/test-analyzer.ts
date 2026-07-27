// packages/core/src/analyzer/test-analyzer.ts

import { Analyzer } from "./analyzer.js";
import { RepositoryGraph } from "../graph/index.js";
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

const analyzer = new Analyzer(graph);

console.log("=== Components ===");
console.log(analyzer.components.getComponents());

console.log();

console.log("=== Dependency Roots ===");
console.log(analyzer.dependencies.findRoots());

console.log();

console.log("Analyzer facade test passed.");