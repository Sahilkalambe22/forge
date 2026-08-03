// path: packages\plugins\mern\src\entities\mongoose.ts

import type { ParsedDocument } from "../../../../core/src/parser/types.js";
import type { MongooseMetadata } from "../parser/types.js";

import type { MongooseModelEntity } from "./model.js";

import { RepositoryEntity } from "../../../../core/src/graph/index.js";

import { mongooseModelEntityId } from "../utils/entityIds.js";

export function buildMongooseEntities(
  document: ParsedDocument,
): RepositoryEntity[] {
  const entities: RepositoryEntity[] = [];

  const mongoose = document.metadata.mongoose as MongooseMetadata;
  for (const model of mongoose.models) {
    const entity: MongooseModelEntity = {
      id: mongooseModelEntityId(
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