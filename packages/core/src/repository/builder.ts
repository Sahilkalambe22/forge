// path: packages\core\src\repository\builder.ts

import { findRepositoryRoot } from "../scanner/repositoryRoot.js";
import { buildIndex } from "../indexer/indexer.js";

import { loadDocument } from "../loader/index.js";
import { parseDocument } from "../parser/index.js";

import { buildRepositoryGraph, CallRelationshipBuilder } from "../graph/index.js";
import { buildProject } from "../project/index.js";

import { Repository } from "./repository.js";

import type { ParsedDocument } from "../parser/types.js";

import type { ExtensionRegistry } from "../pluginManager/index.js";
import { scanPackageJson } from "../scanner/packageScanner.js";

import type { RepositoryFileOverlay } from "../shared/types.js";

export async function buildRepository(
    registry: ExtensionRegistry,
    projectRoot?: string,
    overlay?: RepositoryFileOverlay,
): Promise<Repository> {

    const root =
        projectRoot ??
        await findRepositoryRoot();

    const index =
        await buildIndex(root, overlay);

    const documents: ParsedDocument[] = [];

    for (const file of index.sourceFiles) {

        const document =
            await loadDocument(file, overlay);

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
    const repositoryInfo =
        await scanPackageJson(
            root,
            index.sourceFiles,
            overlay,
        );

    const graph =
        buildRepositoryGraph(
            root,
            documents,
            registry.entityBuilders.getAll(),
            [
                //
                // Temporary built-in relationship builders.
                // These will move to the Core Plugin.
                //
                new CallRelationshipBuilder(),

                ...registry.relationshipBuilders.getAll(),
            ],
        );

    const project =
        buildProject(
            repositoryInfo,
            graph,
            registry.projectDetectors.getDetectors(),
        );

    return new Repository(
        project,
        graph,
    );

}