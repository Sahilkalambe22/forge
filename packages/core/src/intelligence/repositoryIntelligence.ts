// packages/core/src/intelligence/repositoryIntelligence.ts

import path from "node:path";
import { RepositoryGraph } from "../graph/graph.js";
import type {
    GraphNode,
    RepositoryEntity,
} from "../graph/types.js";

import { Resolver, ResolvedReference, ResolvedEntity } from "../resolver/index.js";
import type { ComponentInfo } from "./types.js";

export class RepositoryIntelligence {


    constructor(
        private readonly graph: RepositoryGraph,
        private readonly resolver: Resolver,
    ) { }

    findFile(
        path: string,
    ): GraphNode | undefined {
        return this.graph.getNode(path);
    }

    toRepositoryPath(
        absolutePath: string,
    ): string {

        return path
            .relative(this.graph.root, absolutePath)
            .replaceAll("\\", "/");

    }

    findEntityById(
        id: string,
    ): RepositoryEntity | undefined {
        return this.graph.findEntityById(id);
    }

    findEntitiesByName(
        name: string,
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByName(name);
    }

    findEntityByName(
        type: RepositoryEntity["type"],
        name: string,
    ): RepositoryEntity | undefined {
        return this.graph
            .findEntitiesByName(name)
            .find(
                entity => entity.type === type,
            );
    }

    findEntitiesByType(
        type: RepositoryEntity["type"],
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByType(type);
    }

    findRootFiles(): readonly GraphNode[] {
        return this
            .getFiles()
            .filter(
                file =>
                    this.getFileDependents(
                        file.document.file.path,
                    ).length === 0,
            );
    }

    findLeafFiles(): readonly GraphNode[] {
        return this
            .getFiles()
            .filter(
                file =>
                    this.getFileDependencies(
                        file.document.file.path,
                    ).length === 0,
            );
    }


    getComponents(): ComponentInfo[] {
        return this.findEntitiesByType("component")
            .map(component => ({
                name: component.name,
                path: component.file,
            }));
    }

    findEntitiesByFile(
        file: string,
    ): readonly RepositoryEntity[] {
        return this.graph.findEntitiesByFile(file);
    }

    findReferences(
        entityId: string,
    ): ResolvedReference[] {
        const resolvedEntity =
            this.resolver.resolveEntity(entityId);

        if (!resolvedEntity) {
            return [];
        }

        const references: ResolvedReference[] = [];

        for (const node of this.resolver.resolveGraph()) {
            for (const reference of node.references) {
                if (
                    reference.symbol?.name ===
                    resolvedEntity.entity.name
                ) {
                    references.push(reference);
                }
            }
        }

        return references;
    }

    getFiles(): readonly GraphNode[] {
        return this.graph.getNodes();
    }

    getEntities(): readonly RepositoryEntity[] {
        return this.graph.getEntities();
    }

    getDependencies(
        entityId: string,
    ): readonly RepositoryEntity[] {
        const relationships =
            this.graph.findRelationshipsFrom(entityId);

        const dependencies: RepositoryEntity[] = [];

        for (const relationship of relationships) {
            const entity = this.graph.findEntityById(
                relationship.to,
            );

            if (entity) {
                dependencies.push(entity);
            }
        }

        return dependencies;
    }

    getDependents(
        entityId: string,
    ): readonly RepositoryEntity[] {
        const relationships =
            this.graph.findRelationshipsTo(entityId);

        const dependents: RepositoryEntity[] = [];

        for (const relationship of relationships) {
            const entity = this.graph.findEntityById(
                relationship.from,
            );

            if (entity) {
                dependents.push(entity);
            }
        }

        return dependents;
    }

    getFileDependencies(
        path: string,
    ): readonly GraphNode[] {
        return this.graph
            .getOutgoingFileRelationships(path)
            .map(
                relationship =>
                    this.graph.getNode(
                        relationship.target,
                    ),
            )
            .filter(
                (node): node is GraphNode =>
                    node !== undefined,
            );
    }

    getFileDependents(
        path: string,
    ): readonly GraphNode[] {
        return this.graph
            .getIncomingFileRelationships(path)
            .map(
                relationship =>
                    this.graph.getNode(
                        relationship.source,
                    ),
            )
            .filter(
                (node): node is GraphNode =>
                    node !== undefined,
            );
    }

    resolveEntity(
        entityId: string,
    ): ResolvedEntity | null {
        return this.resolver.resolveEntity(
            entityId,
        );
    }
}