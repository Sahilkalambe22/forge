// path: packages\core\src\intelligence\repositoryIntelligence.ts

import { RepositoryGraph } from "../graph/index.js";
import type { RepositoryEntity } from "../graph/types.js";

export class  RepositoryIntelligence{
    constructor(
        private readonly graph: RepositoryGraph,
    ) {}

    findNode(path: string) {
        return this.graph.getNode(path);
    }

    findEntityById(id: string) {
        return this.graph.findEntityById(id);
    }

    findEntitiesByName(name: string) {
        return this.graph.findEntitiesByName(name);
    }

    findEntitiesByType(
        type: RepositoryEntity["type"],
    ) {
        return this.graph.findEntitiesByType(type);
    }
}