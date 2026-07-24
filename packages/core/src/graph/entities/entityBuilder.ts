// path: packages/core/src/graph/entities/entityBuilder.ts

import type { ParsedDocument } from "../../parser/types.js";

import type {
  ComponentEntity,
  RouteEntity,
  ModelEntity,
} from "./index.js";

import { RepositoryEntity } from "../index.js";

import {
  componentEntityId,
  modelEntityId,
  routeEntityId,
} from "../utils.js";

export function buildEntities(
  document: ParsedDocument,
): RepositoryEntity[] {
  const entities: RepositoryEntity[] = [];

  // React Components
  for (const component of document.react.components) {
    const entity: ComponentEntity = {
      id: componentEntityId(
        document.file.path,
        component.name,
      ),

      type: "component",

      name: component.name,

      file: document.file.path,

      kind: component.kind,

      exported: component.exported,

      defaultExport: component.defaultExport,
    };

    entities.push(entity);
  }

  // Express Routes
  for (const route of document.express.routes) {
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

  // Mongoose Models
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