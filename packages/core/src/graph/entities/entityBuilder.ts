// path: packages/core/src/graph/entities/entityBuilder.ts

import type { ParsedDocument } from "../../parser/types.js";

import { RepositoryEntity } from "../index.js";

import {
  buildReactEntities,
  buildExpressEntities,
  buildMongooseEntities,
} from "../../../../plugins/mern/src/entities/index.js";

export function buildEntities(
  document: ParsedDocument,
): RepositoryEntity[] {
  return [
    ...buildReactEntities(document),
    ...buildExpressEntities(document),
    ...buildMongooseEntities(document),
  ];
}