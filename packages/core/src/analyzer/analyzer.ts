// packages/core/src/analyzer/analyzer.ts

import { RepositoryGraph } from "../graph/index.js";
import { Resolver } from "../resolver/index.js";

import { ComponentAnalyzer } from "./analyzers/componentAnalyzer.js";
import { DependencyAnalyzer } from "./analyzers/dependencyAnalyzer.js";

export class Analyzer {
    public readonly dependencies: DependencyAnalyzer;

    public readonly components: ComponentAnalyzer;

    constructor(
        graph: RepositoryGraph,
    ) {
        const resolver = new Resolver(graph);

        const nodes = resolver.resolveGraph();

        this.dependencies = new DependencyAnalyzer(nodes);
        this.components = new ComponentAnalyzer(nodes);
    }
}