// path: packages\core\src\analyzer\analyzers\unusedFileAnalyzer.ts

import path from "node:path";

import type {
    Analyzer,
    AnalyzerContext,
    AnalysisResult,
    Diagnostic,
} from "../index.js";

export class UnusedFileAnalyzer
    implements Analyzer {

    readonly id = "unused-file";

    readonly name = "Unused File";

    analyze(
        context: AnalyzerContext,
    ): AnalysisResult {

        const diagnostics: Diagnostic[] = [];

        const files =
            context.intelligence.files.getAll();

        for (const file of files) {

            const filePath =
                file.document.file.path;

            //
            // Skip repository entry files.
            //
            if (this.isEntryFile(filePath)) {
                continue;
            }

            const dependents =
                context.intelligence.dependencies
                    .getFileDependents(
                        filePath,
                    );

            if (dependents.length > 0) {
                continue;
            }

            diagnostics.push({
                code: "unused-file",
                severity: "warning",
                message: "File is never imported.",
                file: filePath,
            });

        }

        return {
            diagnostics,
        };

    }

    private isEntryFile(
        filePath: string,
    ): boolean {

        const fileName =
            path.basename(filePath);

        return (
            fileName === "index.ts" ||
            fileName === "index.tsx" ||
            fileName === "main.ts" ||
            fileName === "main.tsx"
        );

    }

}