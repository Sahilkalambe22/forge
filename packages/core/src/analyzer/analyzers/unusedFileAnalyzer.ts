// path: packages\core\src\analyzer\analyzers\unusedFileAnalyzer.ts

import type {
    Analyzer,
    AnalyzerContext,
    AnalysisResult,
    Diagnostic,
} from "../index.js";

export class UnusedFileAnalyzer implements Analyzer {
    readonly id = "unused-file";

    readonly name = "Unused File";

    analyze(
        context: AnalyzerContext,
    ): AnalysisResult {
        const diagnostics: Diagnostic[] = [];

        const files =
            context.intelligence.files.findUnused();

        for (const file of files) {
            diagnostics.push({
                code: "unused-file",
                severity: "warning",
                message: "File is never imported.",
                file: file.document.file.path,
            });
        }

        return { diagnostics };
    }
}