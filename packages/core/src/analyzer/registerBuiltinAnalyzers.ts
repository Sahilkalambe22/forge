// path: packages\core\src\analyzer\registerBuiltinAnalyzers.ts

import type { ExtensionRegistry } from "../pluginManager/index.js";

import {
    DependencyCycleAnalyzer,
    UnusedFileAnalyzer,
    DeadCodeAnalyzer,
    UnusedExportAnalyzer,
    UnresolvedReferenceAnalyzer,
} from "./analyzers/index.js";

export function registerBuiltinAnalyzers(
    registry: ExtensionRegistry,
): void {
    const registeredIds = new Set(
        registry.analyzers.getAll().map(analyzer => analyzer.id),
    );

    const builtins = [
        new DependencyCycleAnalyzer(),
        new UnusedFileAnalyzer(),
        new DeadCodeAnalyzer(),
        new UnusedExportAnalyzer(),
        new UnresolvedReferenceAnalyzer(),
    ];

    for (const analyzer of builtins) {
        if (registeredIds.has(analyzer.id)) continue;

        registry.analyzers.register(analyzer);
        registeredIds.add(analyzer.id);
    }
}
