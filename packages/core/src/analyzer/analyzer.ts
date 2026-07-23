// path: packages/core/src/analyzer/analyzer.ts

import type { ResolvedNode } from "../resolver/types.js";

import { ComponentAnalyzer } from "./analyzers/componentAnalyzer.js";
import { DependencyAnalyzer } from "./analyzers/dependencyAnalyzer.js";

export class Analyzer {
  public readonly dependencies: DependencyAnalyzer;

  public readonly components: ComponentAnalyzer;

  constructor(nodes: ResolvedNode[]) {
    this.dependencies = new DependencyAnalyzer(nodes);
    this.components = new ComponentAnalyzer(nodes);
  }
}