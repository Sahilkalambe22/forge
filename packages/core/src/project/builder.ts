// path: packages\core\src\project\builder.ts

import { Project } from "./project.js";

import type { ProjectData } from "./types.js";

import type { RepositoryInfo } from "../shared/types.js";

export function buildProject(
    repository: RepositoryInfo,
): Project {

    const data: ProjectData = {

        root: repository.root,

        name: repository.name,

        packageManager: repository.packageManager,

        nodeVersion: repository.nodeVersion,

        entryPoints: [],

        configurationFiles: [],

        metadata: {},

    };

    return new Project(data);

}