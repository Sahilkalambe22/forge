// path: packages/core/src/graph/entities/entityBuilder.ts

import type { ParsedDocument } from "../../parser/types.js";

import type { RepositoryEntity } from "../index.js";

export interface EntityBuilder {
  build(document: ParsedDocument): RepositoryEntity[];
}

export function buildEntities(
    document: ParsedDocument,
    entityBuilders: readonly EntityBuilder[],
): RepositoryEntity[] {
    const entities: RepositoryEntity[] = [];

    for (const builder of entityBuilders) {
        entities.push(...builder.build(document));
    }

    return entities;
}