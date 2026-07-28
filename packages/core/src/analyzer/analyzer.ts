// packages/core/src/analyzer/analyzer.ts

import { RepositoryIntelligence } from "../intelligence/index.js";

import { ComponentAnalyzer } from "./analyzers/componentAnalyzer.js";
import { DependencyAnalyzer } from "./analyzers/dependencyAnalyzer.js";

export class Analyzer {
    public readonly dependencies: DependencyAnalyzer;

    public readonly components: ComponentAnalyzer;

    constructor(
        intelligence: RepositoryIntelligence,
    ) {
        this.dependencies =
            new DependencyAnalyzer(intelligence);

        this.components =
            new ComponentAnalyzer(intelligence);
    }

    getComponents() {
        return this.components.getComponents();
    }

    getDependencies(path: string) {
        return this.dependencies.getDependencies(path);
    }
}