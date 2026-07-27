// path: packages\core\src\graph\relationships\components.ts

import type { RepositoryGraph } from "../graph.js";

import { entityRelationshipId } from "../utils.js";

export function buildComponentRelationships(
    graph: RepositoryGraph,
): void {
    const created = new Set<string>();

    for (const relationship of graph.getFileRelationships()) {
        const sourceComponents = graph
            .findEntitiesByFile(relationship.source)
            .filter(
                entity => entity.type === "component",
            );

        const targetComponents = graph
            .findEntitiesByFile(relationship.target)
            .filter(
                entity => entity.type === "component",
            );

        for (const source of sourceComponents) {
            for (const target of targetComponents) {
                const id = entityRelationshipId(
                    source.id,
                    "uses",
                    target.id,
                );

                if (created.has(id)) {
                    continue;
                }

                created.add(id);

                graph.addRelationship({
                    id,
                    type: "uses",
                    from: source.id,
                    to: target.id,
                });
            }
        }
    }
}