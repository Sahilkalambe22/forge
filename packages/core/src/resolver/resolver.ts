// path: packages/core/src/resolver/resolver.ts

import type { GraphNode } from "../graph/types.js";

import { RepositoryGraph } from "../graph/graph.js";

import type { ResolvedImport, ResolvedNode } from "./types.js";

import { resolveImportPath, isRelativeImport } from "./pathResolver.js";

export class Resolver {
  constructor(
    private readonly graph: RepositoryGraph
  ) {}

  resolveNode(node: GraphNode): ResolvedNode {
  const imports: ResolvedImport[] = [];

  for (const imported of node.document.imports) {
    if (!isRelativeImport(imported.source)) {
  continue;
    }

    const resolvedBasePath = resolveImportPath(
      node.document.file.path,
      imported.source,
    );

    const target = this.graph.findNodeByBasePath(resolvedBasePath);

    imports.push({
      source: imported.source,
      target: target ?? null,
    });
  }

  return {
    node,
    imports,
    references: [],
  };
}

   resolveGraph(): ResolvedNode[] {
    return this.graph
      .getNodes()
      .map((node) => this.resolveNode(node));
  }
}
