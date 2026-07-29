// path: packages/core/src/editor/context.ts

import type {
    GraphNode,
    RepositoryEntity,
} from "../graph/index.js";

import type { Resolver } from "../resolver/index.js";
import type { RepositoryIntelligence } from "../intelligence/index.js";

export interface ExecutionContext {
    resolver: Resolver;
    intelligence: RepositoryIntelligence;
}

export interface EntityExecutionContext {
    resolver: Resolver;
    intelligence: RepositoryIntelligence;
    node: GraphNode;
    entity: RepositoryEntity;
}