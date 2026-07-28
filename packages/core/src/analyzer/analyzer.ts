// packages/core/src/analyzer/analyzer.ts

import { RepositoryGraph } from "../graph/index.js";

import { ComponentAnalyzer } from "./analyzers/componentAnalyzer.js";
import { DependencyAnalyzer } from "./analyzers/dependencyAnalyzer.js";
import { RepositoryIntelligence } from "../intelligence/index.js"

export class Analyzer {
    public readonly dependencies: DependencyAnalyzer;

    public readonly components: ComponentAnalyzer;

    constructor(
        graph: RepositoryGraph,
    ) {
        const intelligence =
            new RepositoryIntelligence(graph);

        this.dependencies =
            new DependencyAnalyzer(intelligence);

        this.components =
            new ComponentAnalyzer(intelligence);
    }
}