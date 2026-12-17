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

    analyze(
        context: AnalyzerContext,
    ): AnalysisResult {
        const diagnostics: Diagnostic[] = [];

        for (
            const entity of
            context.intelligence.entities.findUnused()
        ) {
            // React components have explicit export metadata.
            // Other entity types need framework-aware usage detection.
            if (entity.type !== "component") continue;

            if (
                !("exported" in entity) ||
                entity.exported !== false
            ) {
                continue;
            }

            diagnostics.push({
                code: "dead-code",
                severity: "warning",
                message:
                    `Entity "${entity.name}" is never referenced.`,
                file: entity.file,
                entityId: entity.id,
            });
        }

        return { diagnostics };
    }
}