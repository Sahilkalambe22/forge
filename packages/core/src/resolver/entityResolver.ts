// path: packages\core\src\resolver\entityResolver.ts

import type {
    GraphNode,
    RepositoryGraph,
    RepositoryEntity,
} from "../graph/index.js";

import type { CodeSymbol } from "../symbols/index.js";

import type {
    ResolvedEntity,
} from "./types.js";

export function resolveEntity(
    graph: RepositoryGraph,
    entityId: string,
): ResolvedEntity | null {

    const entity =
        graph.findEntityById(entityId);

    if (!entity) {
        return null;
    }

    const node =
        graph.findNodeByEntityId(
            entityId,
        );

    if (!node) {
        return null;
    }

    return {
        node,
        entity,
        symbol: findEntitySymbol(
            node,
            entity,
        ),
    };
}

function findEntitySymbol(
    node: GraphNode,
    entity: RepositoryEntity,
): CodeSymbol | null {

    const symbols =
        node.symbols.findByName(
            entity.name,
        );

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