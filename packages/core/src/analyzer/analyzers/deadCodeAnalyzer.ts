// path: packages\core\src\analyzer\analyzers\deadCodeAnalyzer.ts

import type {
    Analyzer,
    AnalyzerContext,
    AnalysisResult,
    Diagnostic,
} from "../index.js";

export class DeadCodeAnalyzer implements Analyzer {
    readonly id = "dead-code";

    readonly name = "Dead Code";

    analyze(context: AnalyzerContext): AnalysisResult {
        const diagnostics: Diagnostic[] = [];

        for (const entity of context.intelligence.entities.findUnused()) {
            const isCandidate = context.deadCodeProviders.some(
                provider => provider.isCandidate(entity),
            );

            if (!isCandidate) {
                continue;
            }

            diagnostics.push({
                code: "dead-code",
                severity: "warning",
                message: `Entity "${entity.name}" is never referenced.`,
                file: entity.file,
                entityId: entity.id,
            });
        }

        return { diagnostics };
    }
}