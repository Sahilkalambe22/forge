// path: packages\core\src\intelligence\queries\entityQueries.ts

import type {
    GraphNode,
    RepositoryEntity,
} from "../../graph/index.js";

import type { RepositoryGraph } from "../../graph/index.js";
import type { ReferenceQueries } from "./referenceQueries.js";
import type { ResolvedReference } from "../../resolver/index.js";
import type { DependencyQueries } from "./dependencyQueries.js";

export class EntityQueries {
    private readonly referencesByEntity =
        new Map<string, ResolvedReference[]>();

    constructor(
        private readonly graph: RepositoryGraph,
        private readonly references: ReferenceQueries,
        private readonly dependencies: DependencyQueries,
    ) {
        for (const reference of references.getAll()) {
            const entityId = reference.entity?.id;

            if (!entityId) {
                continue;
            }

            const entityReferences =
                this.referencesByEntity.get(entityId) ?? [];

            entityReferences.push(reference);
            this.referencesByEntity.set(
                entityId,
                entityReferences,
            );
        }
    }

    findById(id: string): RepositoryEntity | undefined {
        return this.graph.findEntityById(id);
    }

    findByName(name: string): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByName(name);
    }

    findByType(
        type: RepositoryEntity["type"],
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByType(type);
    }

    findByFile(file: string): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByFile(file);
    }

    findNode(entityId: string): GraphNode | undefined {
        return this.graph.findNodeByEntityId(entityId);
    }

    findOneByName(
        type: RepositoryEntity["type"],
        name: string,
    ): RepositoryEntity | undefined {
        return this.findByName(name).find(
            entity => entity.type === type,
        );
    }

    getAll(): readonly RepositoryEntity[] {
        return this.graph.getEntities();
    }

    isUnused(entityId: string): boolean {
        return this.findReferences(entityId).length === 0;
    }

    findReferences(
        entityId: string,
    ): readonly ResolvedReference[] {
        return this.referencesByEntity.get(entityId) ?? [];
    }

    findUnused(): readonly RepositoryEntity[] {
        return this.getAll().filter(
            entity => this.isUnused(entity.id),
        );
    }

    findDependencies(
        entityId: string,
    ): readonly RepositoryEntity[] {
        return this.dependencies.findDependencies(entityId);
    }

    findDependents(
        entityId: string,
    ): readonly RepositoryEntity[] {
        return this.dependencies.findDependents(entityId);
    }
}
