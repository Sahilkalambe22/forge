// packages/core/src/analyzer/analyzer.ts

import { RepositoryIntelligence } from "../intelligence/index.js";
import { ComponentAnalyzer } from "./analyzers/componentAnalyzer.js";
import { DependencyAnalyzer } from "./analyzers/dependencyAnalyzer.js";
export class Analyzer {
  private readonly dependencies: DependencyAnalyzer;
  private readonly components: ComponentAnalyzer;
  constructor(intelligence: RepositoryIntelligence) {
    this.dependencies = new DependencyAnalyzer(intelligence);
    this.components = new ComponentAnalyzer(intelligence);
  }
  getComponents() {
    return this.components.getComponents();
  }
  getDependencies(path: string) {
    return this.dependencies.getDependencies(path);
  }

  getDependents(path: string) {
    return this.dependencies.getDependents(path);
  }

  findRoots() {
    return this.dependencies.findRoots();
  }

  findLeaves() {
    return this.dependencies.findLeaves();
  }
}