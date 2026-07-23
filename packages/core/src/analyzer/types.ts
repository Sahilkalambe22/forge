// path: packages/core/src/analyzer/types.ts

import type { ResolvedNode } from "../resolver/types.js";

export interface DependencyInfo {
  path: string;
  dependencies: string[];
  dependents: string[];
}

export interface AnalyzerResult {
  nodes: DependencyInfo[];
}

export interface AnalyzerOptions {
  resolvedNodes: ResolvedNode[];
}

export interface ComponentInfo {
  name: string;
  path: string;
}

export interface RouteInfo {
  method: string;
  path: string;
  handler: string;
  file: string;
}