// path: packages\core\src\repository\builder.ts

import { findRepositoryRoot } from "../scanner/repositoryRoot.js";
import { buildIndex } from "../indexer/indexer.js";

import { loadDocument } from "../loader/index.js";
import { parseDocument } from "../parser/index.js";

import { buildRepositoryGraph } from "../graph/index.js";

import type { ParsedDocument } from "../parser/types.js";
import type { RepositoryGraph } from "../graph/index.js";

import type { ExtensionRegistry } from "../pluginManager/index.js";

export async function buildRepository(
    registry: ExtensionRegistry,
    projectRoot?: string,
): Promise<RepositoryGraph> {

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

    return buildRepositoryGraph(
        root,
        documents,
        registry.entityBuilders.getAll(),
    );
}