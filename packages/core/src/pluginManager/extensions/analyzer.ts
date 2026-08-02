// path: packages\core\src\pluginManager\extensions\analyzer.ts

import type { RepositoryIntelligence } from "../../intelligence/index.js";

export interface Analyzer {

    readonly id: string;

    analyze(
        intelligence: RepositoryIntelligence,
    ): void | Promise<void>;

}