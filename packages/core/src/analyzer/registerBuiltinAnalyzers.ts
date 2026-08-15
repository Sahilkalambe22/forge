// path: packages\core\src\analyzer\registerBuiltinAnalyzers.ts

import type { ExtensionRegistry } from "../pluginManager/index.js";

import {
    DependencyCycleAnalyzer,
    UnusedFileAnalyzer,
    DeadCodeAnalyzer,
} from "./analyzers/index.js";

export function registerBuiltinAnalyzers(
    registry: ExtensionRegistry,
): void {

    registry.analyzers.register(
        new DependencyCycleAnalyzer(),
    );

    registry.analyzers.register(
        new UnusedFileAnalyzer(),
    );

    registry.analyzers.register(
        new DeadCodeAnalyzer(),
    );

}