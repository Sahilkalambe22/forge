// path: packages\core\src\repository\repository.ts

import { Project } from "../project/index.js";
import { RepositoryGraph } from "../graph/index.js";

export class Repository {

    constructor(

        public readonly project: Project,

        public readonly graph: RepositoryGraph,

    ) {}

}