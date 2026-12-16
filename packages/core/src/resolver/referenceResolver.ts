// path: packages\core\src\resolver\referenceResolver.ts

import type { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

import type {
    GraphNode,
    RepositoryGraph,
    RepositoryEntity,
} from "../graph/index.js";

import type { ImportSpecifierMetadata } from "../parser/types.js";

import { traverse } from "../parser/ast/traverse.js";
import { referenceId } from "../references/index.js";

import type { CodeSymbol } from "../symbols/index.js";

import type {
    ResolvedImport,
    ResolvedReference,
    ReferenceResolutionStatus,
} from "./types.js";

import { isRelativeImport } from "./pathResolver.js";

type ReferencePath =
    | NodePath<t.Identifier>
    | NodePath<t.JSXIdentifier>;

interface ReferenceResolution {
    symbol: CodeSymbol | null;
    symbolOwner: GraphNode | null;
    resolutionStatus: ReferenceResolutionStatus;
}

export function resolveReferences(
    graph: RepositoryGraph,
    node: GraphNode,
    imports: ResolvedImport[],
): ResolvedReference[] {

    const resolved: ResolvedReference[] = [];

    const referencePaths =
        findReferencePaths(node);

    for (const reference of node.references.getReferences()) {

        const referencePath =
            referencePaths.get(reference.id);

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

        const {
            symbol,
            symbolOwner,
        } = resolution;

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

    const paths =
        new Map<string, ReferencePath>();

    const add = (
        path: ReferencePath,
    ) => {

        const location =
            path.node.loc;

        if (!location) {
            return;
        }

        const id =
            referenceId(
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

    const binding =
        referencePath.scope.getBinding(name);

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
                    candidate.name ===
                    binding.identifier.name &&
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

    const imported =
        node.document.imports
            .flatMap(
                entry =>
                    entry.specifiers.map(
                        specifier => ({
                            source: entry.source,
                            specifier,
                        }),
                    ),
            )
            .find(
                entry =>
                    entry.specifier.local === localName,
            );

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

    const target =
        imports.find(
            entry =>
                entry.source === imported.source,
        )?.target;

    if (!target) {
        return {
            symbol: null,
            symbolOwner: null,
            resolutionStatus: "unresolved",
        };
    }

    const symbol =
        findImportedSymbol(
            target,
            imported.specifier,
            referencePath,
        );

    return {
        symbol,
        symbolOwner: symbol ? target : null,
        resolutionStatus: symbol ? "resolved" : "unresolved",
    };
}

function findImportedSymbol(
    target: GraphNode,
    specifier: ImportSpecifierMetadata,
    referencePath: ReferencePath,
): CodeSymbol | null {

    if (specifier.type === "default") {
        return target.symbols
            .getSymbols()
            .find(
                symbol =>
                    symbol.defaultExport,
            ) ?? null;
    }

    const name =
        specifier.type === "namespace"
            ? getNamespaceMemberName(referencePath)
            : specifier.imported;

    if (!name) {
        return null;
    }

    return target.symbols
        .findByName(name)
        .find(
            symbol =>
                symbol.exported,
        ) ?? null;
}

function getNamespaceMemberName(
    referencePath: ReferencePath,
): string | null {

    const parent =
        referencePath.parent;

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

    const symbols =
        node.symbols.findByName(entity.name);

    const exported =
        symbols.filter(
            symbol =>
                symbol.exported,
        );

    if (exported.length === 1) {
        return exported[0];
    }

    return symbols.length === 1
        ? symbols[0]
        : null;
}
