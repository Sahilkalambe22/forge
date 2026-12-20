// path: packages\core\src\analyzer\analyzerRunner.ts

import type { Analyzer } from "./analyzer.js";
import type { AnalyzerContext } from "./context.js";
import type { AnalysisResult } from "./result.js";
import type { Diagnostic } from "./types.js";
import type { SymbolUsageProvider } from "./symbolUsageProvider.js";
import type { DeadCodeProvider } from "./deadCodeProvider.js";

export class AnalyzerRunner {
    constructor(
        private readonly analyzers: readonly Analyzer[],
        private readonly symbolUsageProviders: readonly SymbolUsageProvider[] = [],
        private readonly deadCodeProviders: readonly DeadCodeProvider[] = [],
    ) {}

    async run(
        context: Omit<
            AnalyzerContext,
            "symbolUsageProviders" | "deadCodeProviders"
        >,
    ): Promise<AnalysisResult> {
        const diagnostics: Diagnostic[] = [];

        const analyzerContext: AnalyzerContext = {
            ...context,
            symbolUsageProviders: this.symbolUsageProviders,
            deadCodeProviders: this.deadCodeProviders,
        };

        for (const analyzer of this.analyzers) {
            const result = await analyzer.analyze(analyzerContext);
            diagnostics.push(...result.diagnostics);
        }

        return { diagnostics };
    }
}
