// path: packages\core\src\repository\builder.ts

import { findRepositoryRoot } from "../scanner/repositoryRoot.js";
import { buildIndex } from "../indexer/indexer.js";

import { loadDocument } from "../loader/index.js";
import { parseDocument } from "../parser/index.js";

import { buildRepositoryGraph } from "../graph/index.js";
import { buildProject } from "../project/index.js";

import { Repository } from "./repository.js";

import type { ParsedDocument } from "../parser/types.js";

import type { ExtensionRegistry } from "../pluginManager/index.js";

import type { RepositoryInfo } from "../shared/types.js";

export async function buildRepository(
    registry: ExtensionRegistry,
    projectRoot?: string,
): Promise<Repository> {

    const root =
        projectRoot ??
        await findRepositoryRoot();

    const index =
        await buildIndex(root);

    const documents: ParsedDocument[] = [];

    for (const file of index.sourceFiles) {

        const document =
            await loadDocument(file);

        const parsed =
            parseDocument(
                document,
                registry.parsers.getAll(),
            );

        if (!parsed) {
            continue;
        }

        documents.push(parsed);

    }

    //
    // Temporary project information.
    // Later this will come from the scanner/project pipeline.
    //
    const repositoryInfo: RepositoryInfo = {

        name: "unknown",

        root,

        packageManager: "npm",

        nodeVersion: process.version,

        dependencies: {},

        devDependencies: {},

    };

    const project =
        buildProject(repositoryInfo);

    const graph =
        buildRepositoryGraph(
            root,
            documents,
            registry.entityBuilders.getAll(),
        );

    return new Repository(
        project,
        graph,
    );

}