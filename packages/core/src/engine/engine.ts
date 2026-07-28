// packages/core/src/engine/engine.ts

import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Analyzer } from "../analyzer/index.js";
import { Planner } from "../planner/index.js";
import { Editor } from "../editor/index.js";

export class ForgeEngine {
    constructor(
        public readonly graph: RepositoryGraph,
        public readonly intelligence: RepositoryIntelligence,
        public readonly analyzer: Analyzer,
        public readonly planner: Planner,
        public readonly editor: Editor,
    ) {}
}