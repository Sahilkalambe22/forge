
// path: packages\core\src\analyzer\analyzers\unresolvedReferenceAnalyzer.ts

import type {
    Analyzer,
    AnalyzerContext,
    AnalysisResult,
    Diagnostic,
} from "../index.js";

export class UnresolvedReferenceAnalyzer implements Analyzer {

    readonly id = "unresolved-reference";

    readonly name = "Unresolved Reference";

    analyze(context: AnalyzerContext): AnalysisResult {
        const diagnostics: Diagnostic[] = [];
        const reported = new Set<string>();

        const references =
            context.intelligence.references.findUnresolved();

        for (const resolved of references) {
            const reference = resolved.reference;
            const filePath = resolved.node.document.file.path;

            const key = `${filePath}::${reference.name}`;

            if (reported.has(key)) {
                continue;
            }

            reported.add(key);

            diagnostics.push({
                code: "unresolved-reference",
                severity: "warning",
                message: `Reference "${reference.name}" could not be resolved.`,
                file: filePath,
            });
        }

        return { diagnostics };
    }
}
