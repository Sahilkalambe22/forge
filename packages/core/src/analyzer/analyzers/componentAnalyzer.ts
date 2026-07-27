// packages/core/src/analyzer/analyzers/componentAnalyzer.ts

import type { ResolvedNode } from "../../resolver/types.js";
import { ComponentInfo } from "../index.js";

export class ComponentAnalyzer {
  constructor(
    private readonly nodes: ResolvedNode[],
  ) { }

  getComponents(): ComponentInfo[] {
    const components: ComponentInfo[] = [];

    for (const node of this.nodes) {
      for (const entity of node.node.entities) {
        if (entity.type !== "component") {
          continue;
        }

        components.push({
          name: entity.name,
          path: entity.file,
        });
      }
    }

    return components;
  }
}