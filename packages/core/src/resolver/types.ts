// path: packages/core/src/resolver/types.ts

import type { GraphNode } from "../graph/types.js";
import type { CodeReference } from "../references/reference.js";
import type { CodeSymbol } from "../symbols/symbol.js";

export interface ResolvedReference {
  reference: CodeReference;
  symbol: CodeSymbol | null;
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

export interface ResolvedReference {
  reference: CodeReference;
  symbol: CodeSymbol | null;
}