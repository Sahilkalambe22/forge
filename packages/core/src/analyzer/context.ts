// path: packages\core\src\analyzer\context.ts

import type { RepositoryIntelligence } from "../intelligence/index.js";
import type { Project } from "../project/index.js";

export interface AnalyzerContext {

    readonly project: Project;
    readonly intelligence: RepositoryIntelligence;

}