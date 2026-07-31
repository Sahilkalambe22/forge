// path: packages\plugins\mern\src\entities\express.ts

import type { ParsedDocument } from "../../../../core/src/parser/types.js";
import type { ExpressMetadata } from "../parser/types.js";
import type {
  RouteEntity,
} from "../../../../core/src/graph/entities/index.js";

import { RepositoryEntity } from "../../../../core/src/graph/index.js";

import {
  routeEntityId,
} from "../../../../core/src/graph/utils.js";

export function buildExpressEntities(
  document: ParsedDocument,
): RepositoryEntity[] {
  const entities: RepositoryEntity[] = [];

const express = document.metadata.express as ExpressMetadata;

for (const route of express.routes) {
    const entity: RouteEntity = {
      id: routeEntityId(
        document.file.path,
        route.method,
        route.path,
      ),

      type: "route",

      name: `${route.method}:${route.path}`,

      method: route.method,

      path: route.path,

      handler: route.handler,

      file: document.file.path,
    };

    entities.push(entity);
  }

  return entities;
}