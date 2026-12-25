// path: packages\core\src\ai\inspection\inspectionExecutor.ts

import type { AIRepositoryQuery } from "../contracts/index.js";
import type { RepositoryIntelligence } from "../../intelligence/index.js";
import type { GraphNode } from "../../graph/index.js";
import type { RepositoryEntity } from "../../graph/index.js";
import type { CodeSymbol } from "../../symbols/index.js";
import type { ResolvedReference } from "../../resolver/index.js";

const MAX_RESULTS = 50;

export interface AIInspectionQueryResult {
    query: AIRepositoryQuery;
    total: number;
    truncated: boolean;
    results: Record<string, unknown>[];
}

function resolveFilePath(
    intelligence: RepositoryIntelligence,
    requestedPath: string,
): string {
    const file = intelligence.files.getAll().find(node =>
        node.document.file.path === requestedPath ||
        node.document.file.relativePath === requestedPath,
    );

    return file?.document.file.path ?? requestedPath;
}

function summarizeEntity(entity: RepositoryEntity) {
    return {
        id: entity.id,
        type: entity.type,
        name: entity.name,
        file: entity.file,
    };
}

function summarizeFile(node: GraphNode) {
    const document = node.document;

    return {
        path: document.file.path,
        relativePath: document.file.relativePath,
        extension: document.file.extension,
        size: document.file.size,
        language: document.language,
        entities: node.entities.map(summarizeEntity),
    };
}

function summarizeSymbol(symbol: CodeSymbol) {
    return {
        id: symbol.id,
        name: symbol.name,
        kind: symbol.kind,
        exported: symbol.exported,
        defaultExport: symbol.defaultExport,
        location: {
            line: symbol.location.start.line,
            column: symbol.location.start.column,
        },
    };
}

function summarizeReference(reference: ResolvedReference) {
    return {
        name: reference.reference.name,
        kind: reference.reference.kind,
        file: reference.node.document.file.relativePath,
        resolutionStatus: reference.resolutionStatus,
        symbol: reference.symbol
            ? {
                name: reference.symbol.name,
                kind: reference.symbol.kind,
            }
            : null,
        entity: reference.entity
            ? summarizeEntity(reference.entity)
            : null,
        location: reference.reference.location
            ? {
                line: reference.reference.location.start.line,
                column: reference.reference.location.start.column,
            }
            : null,
    };
}

function summarizeImport(imported: {
    source: string;
    kind: string;
    isSideEffectOnly: boolean;
    specifiers: readonly {
        type: string;
        imported: string;
        local: string;
    }[];
}) {
    return {
        source: imported.source,
        kind: imported.kind,
        isSideEffectOnly: imported.isSideEffectOnly,
        specifiers: imported.specifiers.map(specifier => ({
            type: specifier.type,
            imported: specifier.imported,
            local: specifier.local,
        })),
    };
}

function summarizeExport(exported: {
    type: string;
    exported: string;
    local?: string;
    source?: string;
}) {
    return {
        type: exported.type,
        exported: exported.exported,
        local: exported.local ?? null,
        source: exported.source ?? null,
    };
}

function runQuery(
    intelligence: RepositoryIntelligence,
    query: AIRepositoryQuery,
): Record<string, unknown>[] {
    switch (query.kind) {
        case "entity_by_name":
            return intelligence.entities
                .findByName(query.name)
                .filter(entity =>
                    query.entityType === null ||
                    entity.type === query.entityType,
                )
                .map(summarizeEntity);

        case "entities_by_type":
            return intelligence.entities
                .findByType(query.entityType)
                .map(summarizeEntity);

        case "file_by_path": {
            const path = resolveFilePath(intelligence, query.path);
            const file = intelligence.files.findByPath(path);

            return file ? [summarizeFile(file)] : [];
        }

        case "file_dependencies": {
            const path = resolveFilePath(intelligence, query.path);

            return intelligence.dependencies
                .findFileDependencies(path)
                .map(summarizeFile);
        }

        case "file_dependents": {
            const path = resolveFilePath(intelligence, query.path);

            return intelligence.dependencies
                .findFileDependents(path)
                .map(summarizeFile);
        }

        case "symbol_by_name":
            return intelligence.symbols
                .findByName(query.name)
                .map(summarizeSymbol);

        case "symbols_by_kind":
            return intelligence.symbols
                .findByKind(query.symbolKind)
                .map(summarizeSymbol);

        case "references_by_name":
            return intelligence.references
                .findByName(query.name)
                .map(summarizeReference);

        case "references_by_file": {
            const path = resolveFilePath(intelligence, query.path);

            return intelligence.references
                .findByFile(path)
                .map(summarizeReference);
        }

        case "imports_for_file": {
            const path = resolveFilePath(intelligence, query.path);

            return intelligence.documents
                .getImports(path)
                .map(summarizeImport);
        }

        case "exports_for_file": {
            const path = resolveFilePath(intelligence, query.path);

            return intelligence.documents
                .getExports(path)
                .map(summarizeExport);
        }

        case "entry_points":
            return intelligence.entryPoints
                .getAll()
                .map(path => ({ path }));
    }
}

export function executeInspectionQueries(
    intelligence: RepositoryIntelligence,
    queries: readonly AIRepositoryQuery[],
): AIInspectionQueryResult[] {
    return queries.map(query => {
        const results = runQuery(intelligence, query);
        const total = results.length;

        return {
            query,
            total,
            truncated: total > MAX_RESULTS,
            results: results.slice(0, MAX_RESULTS),
        };
    });
}
