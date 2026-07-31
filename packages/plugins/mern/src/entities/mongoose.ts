// path: packages\plugins\mern\src\entities\mongoose.ts

import type { ParsedDocument } from "../../../../core/src/parser/types.js";

import type {
  ModelEntity,
} from "../../../../core/src/graph/entities/index.js";

import { RepositoryEntity } from "../../../../core/src/graph/index.js";

import {
  modelEntityId,
} from "../../../../core/src/graph/utils.js";

export function buildMongooseEntities(
  document: ParsedDocument,
): RepositoryEntity[] {
  const entities: RepositoryEntity[] = [];

  for (const model of document.mongoose.models) {
    const entity: ModelEntity = {
      id: modelEntityId(
        document.file.path,
        model.name,
      ),

      type: "model",

      name: model.name,

      file: document.file.path,
    };

    entities.push(entity);
  }

  return entities;
}