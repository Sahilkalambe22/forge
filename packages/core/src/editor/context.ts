    // path: packages/core/src/editor/context.ts

   import type { GraphNode, RepositoryEntity } from "../graph/index.js";
import type { Resolver } from "../resolver/index.js";

export interface ExecutionContext {
    resolver: Resolver;
}

export interface EntityExecutionContext {
    resolver: Resolver;
    node: GraphNode;
    entity: RepositoryEntity;
}