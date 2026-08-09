// packages/core/src/resolver/resolver.ts

import type { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

import type { GraphNode, RepositoryGraph, RepositoryEntity } from "../graph/index.js";
import type { ImportSpecifierMetadata } from "../parser/types.js";
import { traverse } from "../parser/ast/traverse.js";
import { referenceId } from "../references/index.js";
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

type ReferencePath =
  | NodePath<t.Identifier>
  | NodePath<t.JSXIdentifier>;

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
      symbol: this.findEntitySymbol(node, entity),
    };
  }

  private resolveReferences(
    node: GraphNode,
    imports: ResolvedImport[],
  ): ResolvedReference[] {
    const resolved: ResolvedReference[] = [];

    const referencePaths = this.findReferencePaths(node);

    for (const reference of node.references.getReferences()) {
      const referencePath = referencePaths.get(reference.id);

      const {
        symbol,
        symbolOwner,
      } = referencePath
        ? this.resolveReferenceSymbol(node, reference.name, referencePath, imports)
        : { symbol: null, symbolOwner: null };

      let entity: RepositoryEntity | null = null;

      if (symbol && symbolOwner) {

        entity =
          this.graph
            .findEntitiesByFile(
              symbolOwner.document.file.path,
            )
            .find(
              candidate =>
                this.findEntitySymbol(
                  symbolOwner,
                  candidate,
                )?.id === symbol.id,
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

  private findReferencePaths(
    node: GraphNode,
  ): Map<string, ReferencePath> {
    const paths = new Map<string, ReferencePath>();

    const add = (path: ReferencePath) => {
      const location = path.node.loc;

      if (!location) {
        return;
      }

      const id = referenceId(
        node.document.file.relativePath,
        path.node.name,
        location,
      );

      if (node.references.findById(id)) {
        paths.set(id, path);
      }
    };

    traverse(node.document.ast, {
      Identifier(path) {
        add(path);
      },
      JSXIdentifier(path) {
        add(path);
      },
    });

    return paths;
  }

  private resolveReferenceSymbol(
    node: GraphNode,
    name: string,
    referencePath: ReferencePath,
    imports: ResolvedImport[],
  ): {
    symbol: CodeSymbol | null;
    symbolOwner: GraphNode | null;
  } {
    const binding = referencePath.scope.getBinding(name);

    if (!binding) {
      return { symbol: null, symbolOwner: null };
    }

    if (
      t.isImportDefaultSpecifier(binding.path.node) ||
      t.isImportSpecifier(binding.path.node) ||
      t.isImportNamespaceSpecifier(binding.path.node)
    ) {
      return this.resolveImportBinding(
        node,
        binding.identifier.name,
        referencePath,
        imports,
      );
    }

    const symbol = node.symbols.getSymbols().find(
      candidate =>
        candidate.name === binding.identifier.name &&
        candidate.location.start.line === binding.identifier.loc?.start.line &&
        candidate.location.start.column === binding.identifier.loc?.start.column,
    ) ?? null;

    return {
      symbol,
      symbolOwner: symbol ? node : null,
    };
  }

  private resolveImportBinding(
    node: GraphNode,
    localName: string,
    referencePath: ReferencePath,
    imports: ResolvedImport[],
  ): {
    symbol: CodeSymbol | null;
    symbolOwner: GraphNode | null;
  } {
    const imported = node.document.imports
      .flatMap(entry => entry.specifiers.map(specifier => ({
        source: entry.source,
        specifier,
      })))
      .find(entry => entry.specifier.local === localName);

    if (!imported) {
      return { symbol: null, symbolOwner: null };
    }

    const target = imports.find(
      entry => entry.source === imported.source,
    )?.target;

    if (!target) {
      return { symbol: null, symbolOwner: null };
    }

    const symbol = this.findImportedSymbol(
      target,
      imported.specifier,
      referencePath,
    );

    return {
      symbol,
      symbolOwner: symbol ? target : null,
    };
  }

  private findImportedSymbol(
    target: GraphNode,
    specifier: ImportSpecifierMetadata,
    referencePath: ReferencePath,
  ): CodeSymbol | null {
    if (specifier.type === "default") {
      return target.symbols.getSymbols().find(
        symbol => symbol.defaultExport,
      ) ?? null;
    }

    const name = specifier.type === "namespace"
      ? this.getNamespaceMemberName(referencePath)
      : specifier.imported;

    if (!name) {
      return null;
    }

    return target.symbols.findByName(name).find(
      symbol => symbol.exported,
    ) ?? null;
  }

  private getNamespaceMemberName(
    referencePath: ReferencePath,
  ): string | null {
    const parent = referencePath.parent;

    if (
      t.isMemberExpression(parent) &&
      parent.object === referencePath.node &&
      !parent.computed &&
      t.isIdentifier(parent.property)
    ) {
      return parent.property.name;
    }

    if (
      t.isJSXMemberExpression(parent) &&
      parent.object === referencePath.node &&
      t.isJSXIdentifier(parent.property)
    ) {
      return parent.property.name;
    }

    return null;
  }

  private findEntitySymbol(
    node: GraphNode,
    entity: RepositoryEntity,
  ): CodeSymbol | null {
    const symbols = node.symbols.findByName(entity.name);
    const exported = symbols.filter(symbol => symbol.exported);

    if (exported.length === 1) {
      return exported[0];
    }

    return symbols.length === 1
      ? symbols[0]
      : null;
  }
}
