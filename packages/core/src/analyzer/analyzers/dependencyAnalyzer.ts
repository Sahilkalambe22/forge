// packages/core/src/analyzer/analyzers/dependencyAnalyzer.ts

import { RepositoryIntelligence } from "../../intelligence/index.js";

export class DependencyAnalyzer {
    constructor(
        private readonly intelligence: RepositoryIntelligence,
    ) {}

    getDependencies(
        path: string,
    ): string[] {
        return this.intelligence
            .getFileDependencies(path)
            .map(node => node.document.file.path);
    }

    getDependents(
        path: string,
    ): string[] {
        return this.intelligence
            .getFileDependents(path)
            .map(node => node.document.file.path);
    }

    findRoots(): string[] {
        return this.intelligence
            .getFiles()
            .filter(
                file =>
                    this.getDependents(
                        file.document.file.path,
                    ).length === 0,
            )
            .map(
                file => file.document.file.path,
            );
    }

    findLeaves(): string[] {
        return this.intelligence
            .getFiles()
            .filter(
                file =>
                    this.getDependencies(
                        file.document.file.path,
                    ).length === 0,
            )
            .map(
                file => file.document.file.path,
            );
    }
}