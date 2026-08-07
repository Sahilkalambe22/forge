// path: packages\core\src\project\builder.ts

import { Project } from "./project.js";

import type { ProjectData } from "./types.js";

import type { RepositoryInfo } from "../shared/types.js";
import type { ProjectDetector } from "./detector.js";
import type { ProjectBuildContext } from "./context.js";
import type { RepositoryGraph } from "../graph/index.js";


export function buildProject(
    repository: RepositoryInfo,
    graph: RepositoryGraph,
    detectors: readonly ProjectDetector[],
): Project {

    const entryPoints: string[] = [];

    const configurationFiles: string[] = [];

    const metadata: Record<string, unknown> = {};

    const context: ProjectBuildContext = {

    repository,

    graph,

};

    for (const detector of detectors) {

        const result =
            detector.detect(context);

        if (result.entryPoints) {

            entryPoints.push(
                ...result.entryPoints.filter(
                    path => !entryPoints.includes(path),
                ),
            );

        }

        if (result.configurationFiles) {

            configurationFiles.push(
                ...result.configurationFiles.filter(
                    path =>
                        !configurationFiles.includes(path),
                ),
            );

        }

        if (result.metadata) {

            Object.assign(
                metadata,
                result.metadata,
            );

        }

    }

    const data: ProjectData = {

        root: repository.root,

        name: repository.name,

        packageManager: repository.packageManager,

        nodeVersion: repository.nodeVersion,

        entryPoints,

        configurationFiles,

        metadata,

    };

    return new Project(data);

}