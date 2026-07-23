// path: packages/core/src/analyzer/analyzers/dependencyAnalyzer.ts

import type { ResolvedNode } from "../../resolver/types.js";

export class DependencyAnalyzer {
  constructor(
    private readonly nodes: ResolvedNode[],
  ) {}

  /**
   * Returns all resolved dependencies for a file.
   */
  getDependencies(path: string): string[] {
    const node = this.nodes.find(
      (node) => node.node.document.file.path === path,
    );

    if (!node) {
      return [];
    }

    return node.imports
      .map((item) => item.target?.document.file.path ?? null)
      .filter((path): path is string => path !== null);
  }

  /**
   * Returns every file that depends on the given file.
   */
  getDependents(path: string): string[] {
    const dependents: string[] = [];

    for (const node of this.nodes) {
      const dependsOnTarget = node.imports.some(
        (item) => item.target?.document.file.path === path,
      );

      if (dependsOnTarget) {
        dependents.push(node.node.document.file.path);
      }
    }

    return dependents;
  }

  /**
   * Files that are not imported by any other file.
   */
  findRootNodes(): string[] {
    return this.nodes
      .map((node) => node.node.document.file.path)
      .filter((path) => this.getDependents(path).length === 0);
  }

  /**
   * Files that do not import any other repository files.
   */
  findLeafNodes(): string[] {
    return this.nodes
      .filter((node) => this.getDependencies(node.node.document.file.path).length === 0)
      .map((node) => node.node.document.file.path);
  }
}