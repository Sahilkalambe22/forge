// path: packages/core/src/editor/context.ts

import type {
    GraphNode,
    RepositoryEntity,
} from "../graph/index.js";

import type { Resolver } from "../resolver/index.js";
import type { RepositoryIntelligence } from "../intelligence/index.js";
import type { RenameHandlerRegistry } from "../pluginManager/registries/index.js";

export interface ExecutionContext {
    projectRoot: string;
    resolver: Resolver;
    intelligence: RepositoryIntelligence;
    renameHandlers: RenameHandlerRegistry;
}

export interface EntityExecutionContext {
    resolver: Resolver;
    intelligence: RepositoryIntelligence;
    node: GraphNode;
    entity: RepositoryEntity;
}
