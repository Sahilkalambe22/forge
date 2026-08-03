// path: packages\core\src\intelligence\queries\entityQueries.ts

import type {
    GraphNode,
    RepositoryEntity,
} from "../../graph/index.js";

import type { RepositoryGraph } from "../../graph/index.js";

export class EntityQueries {
    

    constructor(
        private readonly graph: RepositoryGraph,
    ) {}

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

}