// path: packages\core\src\analyzer\result.ts\

import type { Diagnostic } from "./types.js";

export interface AnalysisResult {
    
    
    readonly diagnostics: readonly Diagnostic[];

    readonly data?: unknown;

}