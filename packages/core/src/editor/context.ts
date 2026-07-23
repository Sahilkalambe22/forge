    // path: packages/core/src/editor/context.ts

    import type { RepositoryGraph } from "../graph/index.js";

    export interface ExecutionContext {
        graph: RepositoryGraph;
    }