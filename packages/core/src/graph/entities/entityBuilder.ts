// path: packages/core/src/graph/entities/entityBuilder.ts

import type { ParsedDocument } from "../../parser/types.js";

import type {
  ComponentEntity,
  RouteEntity,
  ModelEntity,
} from "./index.js";
import { RepositoryEntity } from "../index.js";

export function buildEntities(
  document: ParsedDocument,
): RepositoryEntity[] {
  const entities: RepositoryEntity[] = [];
  

  // React Components
  for (const component of document.react.components) {
    const id =`${document.file.path}#${component.name}`;
    const entity: ComponentEntity = {
      id,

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
    const id = `${document.file.path}#${route.method}:${route.path}`;
    const entity: RouteEntity = {
    id,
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
    const id = `${document.file.path}#${model.name}`;
    const entity: ModelEntity = {
      id,

      type: "model",

      name: model.name,

      file: document.file.path,
    };

    entities.push(entity);
  }

  return entities;
}