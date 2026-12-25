// path: packages\core\src\intelligence\queries\entryPointQueries.ts

import type { Project } from "../../project/index.js";

export class EntryPointQueries {

    constructor(
        private readonly project: Project,
    ) {}

    getAll(): readonly string[] {

        return this.project.entryPoints;

    }

    has(
        path: string,
    ): boolean {

        return this.project.hasEntryPoint(path);

    }

}