// path: packages\core\src\analyzer\symbolUsageProvider.ts

import type { AnalyzerContext } from "./context.js";
import type { CodeSymbol } from "../symbols/index.js";

export interface SymbolUsageProvider {
    isUsed(
        symbol: CodeSymbol,
        context: AnalyzerContext,
    ): boolean;
}