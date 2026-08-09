// path: packages\core\src\analyzer\context.ts

import type { RepositoryIntelligence } from "../intelligence/index.js";

export interface AnalyzerContext {

    readonly intelligence: RepositoryIntelligence;

}