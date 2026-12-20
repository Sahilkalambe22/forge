// path: packages\plugins\mern\src\analyzers\reactLazyUsageProvider.ts

import type {
    SymbolUsageProvider,
    AnalyzerContext,
} from "../../../../core/src/analyzer/index.js";

import type { CodeSymbol } from "../../../../core/src/symbols/index.js";
import type { ReactMetadata } from "../parser/types.js";

import {
    resolveImportPath,
    removeExtension,
} from "../../../../core/src/resolver/pathResolver.js";

export const reactLazyUsageProvider: SymbolUsageProvider = {
    isUsed(
        symbol: CodeSymbol,
        context: AnalyzerContext,
    ): boolean {
        if (!symbol.defaultExport) {
            return false;
        }

        for (const document of context.intelligence.documents.getAll()) {
            const metadata = document.metadata.react as
                | ReactMetadata
                | undefined;

            if (!metadata?.lazyImports?.length) {
                continue;
            }

            const dependencies =
                context.intelligence.dependencies.findFileDependencies(
                    document.file.path,
                );

            for (const source of metadata.lazyImports) {
                const resolvedPath = removeExtension(
                    resolveImportPath(document.file.path, source),
                );

                const target = dependencies.find(
                    dependency =>
                        removeExtension(
                            dependency.document.file.path,
                        ) === resolvedPath,
                );

                if (!target) continue;

                const targetSymbols =
                    context.intelligence.symbols.findByFile(
                        target.document.file.path,
                    );

                if (
                    targetSymbols.some(
                        candidate => candidate.id === symbol.id,
                    )
                ) {
                    return true;
                }
            }
        }

        return false;
    },
};
