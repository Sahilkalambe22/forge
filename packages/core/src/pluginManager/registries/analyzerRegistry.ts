// path: packages\core\src\pluginManager\registries\analyzerRegistry.ts

import type { Analyzer } from "../../analyzer/index.js";

export class AnalyzerRegistry {

    private readonly analyzers: Analyzer[] = [];

    register(
        analyzer: Analyzer,
    ): void {

        if (this.analyzers.includes(analyzer)) {
            return;
        }

        this.analyzers.push(analyzer);

    }

    getAll(): readonly Analyzer[] {
        return this.analyzers;
    }

    clear(): void {
        this.analyzers.length = 0;
    }

}