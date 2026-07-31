// path: packages\core\src\repository\builder.ts

import { findRepositoryRoot } from "../scanner/repositoryRoot.js";
import { buildIndex } from "../indexer/indexer.js";

import { loadDocument } from "../loader/index.js";
import { parseDocument } from "../parser/index.js";

import { buildRepositoryGraph } from "../graph/index.js";

import type { ParsedDocument } from "../parser/types.js";
import type { RepositoryGraph } from "../graph/index.js";
import type { EntityBuilder } from "../graph/entities/entityBuilder.js";
import type { ParserCapability } from "../../../plugin/src/capabilities/parser.js";

export async function buildRepository(
    parserCapabilities: readonly ParserCapability[],
    entityBuilders: readonly EntityBuilder[],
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
                parserCapabilities,
            );

        if (!parsed) {
            continue;
        }

        documents.push(parsed);
    }

    return buildRepositoryGraph(
        documents,
        entityBuilders,
    );
}