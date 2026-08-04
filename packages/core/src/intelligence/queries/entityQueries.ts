// path: packages\core\src\intelligence\queries\entityQueries.ts

import type {
    GraphNode,
    RepositoryEntity,
} from "../../graph/index.js";

import type { RepositoryGraph } from "../../graph/index.js";
import type { ReferenceQueries } from "./referenceQueries.js";

export class EntityQueries {


    constructor(
        private readonly graph: RepositoryGraph,
        private readonly references: ReferenceQueries,
    ) { }

    findById(
        id: string,
    ): RepositoryEntity | undefined {
        return this.graph.findEntityById(id);
    }

    findByName(
        name: string,
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByName(name);
    }

    findByType(
        type: RepositoryEntity["type"],
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByType(type);
    }

    findByFile(
        file: string,
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByFile(file);
    }

    findNode(
        entityId: string,
    ): GraphNode | undefined {
        return this.graph.findNodeByEntityId(entityId);
    }

    getAll(): readonly RepositoryEntity[] {

        return this.graph.getEntities();

    }

    isUnused(
        entityId: string,
    ): boolean {

        return this.references
            .findReferences(entityId)
            .length === 0;

    }

    findUnused(): readonly RepositoryEntity[] {

        return this.getAll().filter(
            entity =>
                this.isUnused(entity.id),
        );

    }

}