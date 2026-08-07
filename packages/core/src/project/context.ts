// path: packages\core\src\project\context.ts

import type { RepositoryGraph } from "../graph/index.js";
import type { RepositoryInfo } from "../shared/types.js";

export interface ProjectBuildContext {

    readonly repository: RepositoryInfo;

    readonly graph: RepositoryGraph;

}