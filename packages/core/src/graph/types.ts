// path: packages/core/src/graph/types.ts

import type { ParsedDocument } from "../parser/types.js";
import type {
  ComponentEntity,
  RouteEntity,
  ModelEntity,
} from "./entities/index.js";
import type { SymbolTable } from "../symbols/index.js";
import type { ReferenceTable } from "../references/index.js";

export interface GraphNode {
  document: ParsedDocument;
  symbols: SymbolTable;
  references: ReferenceTable;
  entities: RepositoryEntity[];

}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
}

export interface GraphStats {
    nodeCount: number;

    entityRelationshipCount: number;

    fileRelationshipCount: number;
}



export type RepositoryEntity =
  | ComponentEntity
  | RouteEntity
  | ModelEntity;