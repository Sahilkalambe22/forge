// packages/core/src/resolver/resolver.ts

import type { GraphNode, RepositoryGraph, RepositoryEntity } from "../graph/index.js";
import type { CodeSymbol } from "../symbols/index.js";

import type {
  ResolvedEntity,
  ResolvedImport,
  ResolvedNode,
  ResolvedReference,
} from "./types.js";

import {
  isRelativeImport,
  resolveImportPath,
} from "./pathResolver.js";

export class Resolver {
  constructor(
    private readonly graph: RepositoryGraph,
  ) { }

  resolveNode(
    node: GraphNode,
  ): ResolvedNode {
    const imports: ResolvedImport[] = [];

    for (const imported of node.document.imports) {
      if (!isRelativeImport(imported.source)) {
        continue;
      }

      const resolvedBasePath = resolveImportPath(
        node.document.file.path,
        imported.source,
      );

      const target =
        this.graph.findNodeByBasePath(
          resolvedBasePath,
        );

      imports.push({
        source: imported.source,
        target: target ?? null,
      });
    }

    const references = this.resolveReferences(
      node,
      imports,
    );

    return {
      node,
      imports,
      references,
    };
  }

  resolveGraph(): ResolvedNode[] {
    return this.graph
      .getNodes()
      .map((node) => this.resolveNode(node));
  }

  resolveEntity(
    entityId: string,
  ): ResolvedEntity | null {
    const entity =
      this.graph.findEntityById(entityId);

    if (!entity) {
      return null;
    }

    const node =
      this.graph.findNodeByEntityId(entityId);

    if (!node) {
      return null;
    }

    return {
      node,
      entity,
    };
  }

  private resolveReferences(
    node: GraphNode,
    imports: ResolvedImport[],
  ): ResolvedReference[] {
    const resolved: ResolvedReference[] = [];

    for (const reference of node.references.getReferences()) {
      let symbol: CodeSymbol | null = null;

      let symbolOwner: GraphNode | null = null;

      symbol =
        node.symbols.findByName(
          reference.name,
        )[0] ?? null;

      if (symbol) {
        symbolOwner = node;
      }

      if (!symbol) {
        for (const imported of imports) {
          if (!imported.target) {
            continue;
          }

          symbol =
            imported.target.symbols.findByName(
              reference.name,
            )[0] ?? null;

          if (symbol) {

            symbolOwner =
              imported.target;

            break;

          }
        }
      }

      let entity: RepositoryEntity | null = null;

      if (symbol && symbolOwner) {

        entity =
          this.graph
            .findEntitiesByFile(
              symbolOwner.document.file.path,
            )
            .find(
              entity =>
                entity.name === symbol.name,
            ) ?? null;

      }

      resolved.push({
        node,
        reference,
        symbol,
        symbolOwner,
        entity,
      });
    }

    return resolved;
  }
}