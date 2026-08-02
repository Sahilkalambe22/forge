// path: packages\core\src\analyzer\result.ts\

import type { Diagnostic } from "./types.js";

export interface AnalysisResult {

    /**
     * Diagnostics produced by the analyzer.
     */
    readonly diagnostics: readonly Diagnostic[];

}