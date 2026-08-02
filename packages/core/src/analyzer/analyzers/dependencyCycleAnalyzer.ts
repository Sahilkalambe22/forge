// path: packages\core\src\analyzer\analyzers\dependencyCycleAnalyzer.ts

import type {
    Analyzer,
    AnalyzerContext,
    AnalysisResult,
    Diagnostic,
} from "../index.js";

export class DependencyCycleAnalyzer
    implements Analyzer {

    readonly id = "dependency-cycle";

    readonly name = "Dependency Cycle";

    analyze(
        context: AnalyzerContext,
    ): AnalysisResult {

        const diagnostics: Diagnostic[] = [];

        const files =
            context.intelligence.getFiles();

        console.log(
            `[${this.name}] Analyzing ${files.length} files...`,
        );

        return {
            diagnostics,
        };
    }

}