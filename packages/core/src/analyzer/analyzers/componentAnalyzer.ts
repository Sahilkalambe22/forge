// path: packages/core/src/analyzer/analyzers/componentAnalyzer.ts

import type { ResolvedNode } from "../../resolver/types.js";
import { ComponentInfo } from "../index.js";


export class ComponentAnalyzer {
  constructor(
    private readonly nodes: ResolvedNode[],
  ) {}

  getComponents(): ComponentInfo[] {
    const components: ComponentInfo[] = [];

    for (const node of this.nodes) {
      if (!this.isComponent(node)) {
        continue;
      }

      const { file } = node.node.document;

      components.push({
        name: this.getComponentName(file.path),
        path: file.path,
      });
    }

    return components;
  }

  private isComponent(node: ResolvedNode): boolean {
    const { file, exports } = node.node.document;

    return (
      (file.extension === ".tsx" ||
        file.extension === ".jsx") &&
      exports.length > 0
    );
  }

  private getComponentName(path: string): string {
    const filename = path.split("/").pop()!;

    return filename.replace(/\.[^.]+$/, "");
  }
}