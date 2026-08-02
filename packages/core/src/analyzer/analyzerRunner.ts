// path: packages\core\src\analyzer\analyzerRunner.ts

import type { Analyzer } from "./analyzer.js";
import type { AnalyzerContext } from "./context.js";
import type { AnalysisResult } from "./result.js";
import type { Diagnostic } from "./types.js";

export class AnalyzerRunner {

    constructor(
        private readonly analyzers: readonly Analyzer[],
    ) {}

    async run(
        context: AnalyzerContext,
    ): Promise<AnalysisResult> {

        const diagnostics: Diagnostic[] = [];

        for (const analyzer of this.analyzers) {

            const result = await analyzer.analyze(context);

            diagnostics.push(
                ...result.diagnostics,
            );

        }

        return {
            diagnostics,
        };

    }

}