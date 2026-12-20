// path: packages\core\src\analyzer\unusedExportAnalyzer.ts

import type {
    Analyzer,
    AnalyzerContext,
    AnalysisResult,
    Diagnostic,
} from "../index.js";

export class UnusedExportAnalyzer implements Analyzer {
    readonly id = "unused-export";
    readonly name = "Unused Export";

    analyze(context: AnalyzerContext): AnalysisResult {
        const diagnostics: Diagnostic[] = [];

        for (const file of context.intelligence.files.getAll()) {
            const filePath = file.document.file.path;
            const relativePath = file.document.file.relativePath;

            if (context.intelligence.entryPoints.has(relativePath)) {
                continue;
            }

            const symbols =
                context.intelligence.symbols.findByFile(filePath);

            for (const symbol of symbols) {
                if (!symbol.exported) continue;

                const references =
                    context.intelligence.references.findBySymbol(
                        symbol.id,
                    );

                if (references.length > 0) continue;

                const isUsedByProvider =
                    context.symbolUsageProviders.some(provider =>
                        provider.isUsed(symbol, context),
                    );

                if (isUsedByProvider) continue;

                diagnostics.push({
                    code: "unused-export",
                    severity: "warning",
                    message: `Exported symbol "${symbol.name}" is never referenced.`,
                    file: filePath,
                });
            }
        }

        return { diagnostics };
    }
}
