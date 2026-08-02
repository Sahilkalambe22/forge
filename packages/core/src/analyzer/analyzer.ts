// path: packages\core\src\analyzer\analyzer.ts

import type { AnalyzerContext } from "./context.js";
import type { AnalysisResult } from "./result.js";

export interface Analyzer {

    /**
     * Unique identifier.
     * Example:
     *  - dead-code
     *  - dependency-cycle
     */
    readonly id: string;

    /**
     * Human-readable name.
     */
    readonly name: string;

    /**
     * Analyze the repository.
     */
    analyze(
        context: AnalyzerContext,
    ): AnalysisResult | Promise<AnalysisResult>;

}