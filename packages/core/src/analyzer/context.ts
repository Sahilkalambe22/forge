// path: packages\core\src\analyzer\context.ts

import type { RepositoryIntelligence } from "../intelligence/index.js";

export interface AnalyzerContext {

    /**
     * Repository query API.
     */
    readonly intelligence: RepositoryIntelligence;

}