// path: packages\core\src\graph\relationships\builders\callRelationshipBuilder.ts

import type { RepositoryGraph } from "../../graph.js";

import type { Resolver } from "../../../resolver/index.js";

import { entityRelationshipId } from "../../utils.js";

import type { RelationshipBuilder } from "./relationshipBuilder.js";

export class CallRelationshipBuilder
    implements RelationshipBuilder {

    build(
        graph: RepositoryGraph,
        resolver: Resolver,
    ): void {

        const created = new Set<string>();

        for (const resolvedNode of resolver.resolveGraph()) {

            const callers =
                graph.findEntitiesByFile(
                    resolvedNode.node.document.file.path,
                );

            if (callers.length === 0) {
                continue;
            }

            for (const reference of resolvedNode.references) {

                if (!reference.entity) {
                    continue;
                }

                for (const caller of callers) {

                    if (
                        caller.id ===
                        reference.entity.id
                    ) {
                        continue;
                    }

                    const id =
                        entityRelationshipId(
                            caller.id,
                            "calls",
                            reference.entity.id,
                        );

                    if (created.has(id)) {
                        continue;
                    }

                    created.add(id);

                    graph.addRelationship({
                        id,
                        type: "calls",
                        from: caller.id,
                        to: reference.entity.id,
                    });

                }

            }

        }

    }

}