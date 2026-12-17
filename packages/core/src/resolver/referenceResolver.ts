// path: packages\core\src\resolver\referenceResolver.ts

import type { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

import type {
    GraphNode,
    RepositoryGraph,
    RepositoryEntity,
} from "../graph/index.js";

import { traverse } from "../parser/ast/traverse.js";
import { referenceId } from "../references/index.js";

import type { CodeSymbol } from "../symbols/index.js";

import type {
    ResolvedImport,
    ResolvedReference,
    ReferenceResolutionStatus,
} from "./types.js";

import {
    isRelativeImport,
    resolveImportPath,
} from "./pathResolver.js";

type ReferencePath =
    | NodePath<t.Identifier>
    | NodePath<t.JSXIdentifier>;

interface ReferenceResolution {
    symbol: CodeSymbol | null;
    symbolOwner: GraphNode | null;
    resolutionStatus: ReferenceResolutionStatus;
}

export interface ExportResolution {
    symbol: CodeSymbol;
    owner: GraphNode;
}

export function resolveReferences(
    graph: RepositoryGraph,
    node: GraphNode,
    imports: ResolvedImport[],
): ResolvedReference[] {
    const resolved: ResolvedReference[] = [];
    const referencePaths = findReferencePaths(node);

    for (const reference of node.references.getReferences()) {
        const referencePath = referencePaths.get(reference.id);

        const resolution = referencePath
            ? resolveReferenceSymbol(
                graph,
                node,
                reference.name,
                referencePath,
                imports,
            )
            : {
                symbol: null,
                symbolOwner: null,
                resolutionStatus: "unbound" as const,
            };

        const { symbol, symbolOwner } = resolution;

        let entity: RepositoryEntity | null = null;

        if (symbol && symbolOwner) {
            entity =
                graph
                    .findEntitiesByFile(
                        symbolOwner.document.file.path,
                    )
                    .find(
                        candidate =>
                            findEntitySymbol(
                                symbolOwner,
                                candidate,
                            )?.id === symbol.id,
                    ) ?? null;
        }

        resolved.push({
            node,
            reference,
            symbol,
            symbolOwner,
            entity,
            resolutionStatus: resolution.resolutionStatus,
        });
    }

    return resolved;
}

function findReferencePaths(
    node: GraphNode,
): Map<string, ReferencePath> {
    const paths = new Map<string, ReferencePath>();

    const add = (path: ReferencePath) => {
        const location = path.node.loc;

        if (!location) {
            return;
        }

        const id = referenceId(
            node.document.file.relativePath,
            path.node.name,
            location,
        );

        if (node.references.findById(id)) {
            paths.set(id, path);
        }
    };

    traverse(node.document.ast, {
        Identifier(path) {
            add(path);
        },

        JSXIdentifier(path) {
            add(path);
        },
    });

    return paths;
}

function resolveReferenceSymbol(
    graph: RepositoryGraph,
    node: GraphNode,
    name: string,
    referencePath: ReferencePath,
    imports: ResolvedImport[],
): ReferenceResolution {
    const binding = referencePath.scope.getBinding(name);

    if (!binding) {
        return {
            symbol: null,
            symbolOwner: null,
            resolutionStatus: "unbound",
        };
    }

    if (
        t.isImportDefaultSpecifier(binding.path.node) ||
        t.isImportSpecifier(binding.path.node) ||
        t.isImportNamespaceSpecifier(binding.path.node)
    ) {
        return resolveImportBinding(
            graph,
            node,
            binding.identifier.name,
            referencePath,
            imports,
        );
    }

    const symbol =
        node.symbols
            .getSymbols()
            .find(
                candidate =>
                    candidate.name === binding.identifier.name &&
                    candidate.location.start.line ===
                        binding.identifier.loc?.start.line &&
                    candidate.location.start.column ===
                        binding.identifier.loc?.start.column,
            ) ?? null;

    return {
        symbol,
        symbolOwner: symbol ? node : null,
        resolutionStatus: symbol ? "resolved" : "unbound",
    };
}

function resolveImportBinding(
    graph: RepositoryGraph,
    node: GraphNode,
    localName: string,
    referencePath: ReferencePath,
    imports: ResolvedImport[],
): ReferenceResolution {
    const imported = node.document.imports
        .flatMap(entry =>
            entry.specifiers.map(specifier => ({
                source: entry.source,
                specifier,
            })),
        )
        .find(entry => entry.specifier.local === localName);

    if (!imported) {
        return {
            symbol: null,
            symbolOwner: null,
            resolutionStatus: "unresolved",
        };
    }

    if (!isRelativeImport(imported.source)) {
        return {
            symbol: null,
            symbolOwner: null,
            resolutionStatus: "external",
        };
    }

    const target = imports.find(
        entry => entry.source === imported.source,
    )?.target;

    if (!target) {
        return {
            symbol: null,
            symbolOwner: null,
            resolutionStatus: "unresolved",
        };
    }

    const exportedName =
        imported.specifier.type === "default"
            ? "default"
            : imported.specifier.type === "namespace"
                ? getNamespaceMemberName(referencePath)
                : imported.specifier.imported;

    if (!exportedName) {
        return {
            symbol: null,
            symbolOwner: null,
            resolutionStatus: "unresolved",
        };
    }

    const result = resolveExportedSymbol(
        graph,
        target,
        exportedName,
        new Set(),
    );

    return {
        symbol: result?.symbol ?? null,
        symbolOwner: result?.owner ?? null,
        resolutionStatus: result ? "resolved" : "unresolved",
    };
}

export function resolveExportedSymbol(
    graph: RepositoryGraph,
    node: GraphNode,
    exportedName: string,
    visited: Set<string> = new Set(),
): ExportResolution | null {
    const visitKey = `${node.document.file.path}::${exportedName}`;

    if (visited.has(visitKey)) {
        return null;
    }

    const nextVisited = new Set(visited);
    nextVisited.add(visitKey);

    const candidates: ExportResolution[] = [];

    for (const entry of node.document.exports) {
        // export * forwards named exports, but not default exports.
        if (entry.type === "namespace") {
            if (!entry.source || exportedName === "default") {
                continue;
            }

            const target = resolveExportSource(
                graph,
                node,
                entry.source,
            );

            if (!target) {
                continue;
            }

            const result = resolveExportedSymbol(
                graph,
                target,
                exportedName,
                nextVisited,
            );

            if (result) {
                candidates.push(result);
            }

            continue;
        }

        if (entry.exported !== exportedName) {
            continue;
        }

        // export { Local as Public } from "./module"
        if (entry.source) {
            const target = resolveExportSource(
                graph,
                node,
                entry.source,
            );

            if (!target) {
                continue;
            }

            const result = resolveExportedSymbol(
                graph,
                target,
                entry.local ?? entry.exported,
                nextVisited,
            );

            if (result) {
                candidates.push(result);
            }

            continue;
        }

        if (!entry.local) {
            continue;
        }

        // import { App } from "./App"; export { App };
        const imported = node.document.imports
            .flatMap(importEntry =>
                importEntry.specifiers.map(specifier => ({
                    source: importEntry.source,
                    specifier,
                })),
            )
            .find(
                item => item.specifier.local === entry.local,
            );

        if (imported) {
            if (!isRelativeImport(imported.source)) {
                continue;
            }

            const target = resolveExportSource(
                graph,
                node,
                imported.source,
            );

            if (!target || imported.specifier.type === "namespace") {
                continue;
            }

            const result = resolveExportedSymbol(
                graph,
                target,
                imported.specifier.type === "default"
                    ? "default"
                    : imported.specifier.imported,
                nextVisited,
            );

            if (result) {
                candidates.push(result);
            }

            continue;
        }

        const symbol = node.symbols
            .findByName(entry.local)
            .find(candidate =>
                exportedName === "default"
                    ? candidate.defaultExport
                    : candidate.exported,
            );

        if (symbol) {
            candidates.push({
                symbol,
                owner: node,
            });
        }
    }

    // Multiple star exports can expose the same name.
    // Resolve only when they identify one unique declaration.
    const unique = new Map<string, ExportResolution>();

    for (const candidate of candidates) {
        const key =
            `${candidate.owner.document.file.path}::${candidate.symbol.id}`;

        unique.set(key, candidate);
    }

    return unique.size === 1
        ? [...unique.values()][0]
        : null;
}

function resolveExportSource(
    graph: RepositoryGraph,
    node: GraphNode,
    source: string,
): GraphNode | null {
    if (!isRelativeImport(source)) {
        return null;
    }

    const resolvedPath = resolveImportPath(
        node.document.file.path,
        source,
    );

    return graph.findNodeByBasePath(resolvedPath) ?? null;
}

function getNamespaceMemberName(
    referencePath: ReferencePath,
): string | null {
    const parent = referencePath.parent;

    if (
        t.isMemberExpression(parent) &&
        parent.object === referencePath.node &&
        !parent.computed &&
        t.isIdentifier(parent.property)
    ) {
        return parent.property.name;
    }

    if (
        t.isJSXMemberExpression(parent) &&
        parent.object === referencePath.node &&
        t.isJSXIdentifier(parent.property)
    ) {
        return parent.property.name;
    }

    return null;
}

function findEntitySymbol(
    node: GraphNode,
    entity: RepositoryEntity,
): CodeSymbol | null {
    const symbols = node.symbols.findByName(entity.name);

    const exported = symbols.filter(
        symbol => symbol.exported,
    );

    if (exported.length === 1) {
        return exported[0];
    }

    return symbols.length === 1
        ? symbols[0]
        : null;
}
