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

        for (const file of files) {

            const dependencies =
                context.intelligence.getFileDependencies(
                    file.document.file.path,
                );

            console.log(
                file.document.file.path,
                "->",
                dependencies.map(
                    dependency =>
                        dependency.document.file.path,
                ),
            );

        }

        return {
            diagnostics,
        };

    }

}