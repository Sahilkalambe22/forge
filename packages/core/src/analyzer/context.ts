// path: packages\core\src\analyzer\context.ts

import type { RepositoryIntelligence } from "../intelligence/index.js";
import type { SymbolUsageProvider } from "./symbolUsageProvider.js";

export interface AnalyzerContext {
    readonly intelligence: RepositoryIntelligence;
    readonly symbolUsageProviders: readonly SymbolUsageProvider[];
}