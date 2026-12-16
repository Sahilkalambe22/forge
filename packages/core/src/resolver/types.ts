// path: packages/core/src/resolver/types.ts

import type { GraphNode, RepositoryEntity } from "../graph/index.js";
import type { CodeReference } from "../references/reference.js";
import type { CodeSymbol } from "../symbols/symbol.js";

export interface ResolvedReference {
  node: GraphNode;
  reference: CodeReference;
  symbol: CodeSymbol | null;
  symbolOwner: GraphNode | null;
  entity: RepositoryEntity | null;
  resolutionStatus: ReferenceResolutionStatus;
}

export interface ResolvedImport {
    source: string;

    target: GraphNode | null;
}

export interface ResolvedNode {
  node: GraphNode;
  imports: ResolvedImport[];
  references: ResolvedReference[];
}

export interface ResolvedEntity {
    node: GraphNode;
    entity: RepositoryEntity;
    symbol: CodeSymbol | null;
}

export type ReferenceResolutionStatus =
    | "resolved"
    | "unresolved"
    | "external"
    | "unbound";