// path: packages\plugins\mern\src\entities\react

import type { ParsedDocument } from "../../../../core/src/parser/types.js";
import type { ReactMetadata } from "../parser/types.js";

import type {
  ComponentEntity,
} from "../../../../core/src/graph/entities/index.js";

import type { RepositoryEntity } from "../../../../core/src/graph/index.js";

import {
  componentEntityId,
} from "../../../../core/src/graph/utils.js";

export function buildReactEntities(
  document: ParsedDocument,
): RepositoryEntity[] {
  const entities: RepositoryEntity[] = [];

  const react = document.metadata.react as ReactMetadata;

  for (const component of react.components) {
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

  return entities;
}