import type { File } from "@babel/types";

import type { GraphNode } from "../graph/types.js";
import type { ParsedDocument } from "../parser/types.js";
import type { ResolvedNode } from "../resolver/types.js";
import type { SourceFile } from "../shared/types.js";

import { Analyzer } from "./analyzer.js";
import { SymbolTable } from "../symbols/index.js";

function createResolvedNode(
  path: string,
  exports: string[] = [],
): ResolvedNode {
  const extension = path.slice(path.lastIndexOf("."));

  const file: SourceFile = {
    path,
    extension,
    relativePath: path,
    size: 0,
  };

  const document: ParsedDocument = {
    file,
    content: "",
    language: extension === ".jsx" ? "jsx" : "tsx",
    ast: {} as File,
    imports: [],
    exports: exports.map((name) => ({
      type: "named",
      exported: name,
      local: name,
      
    })),
    express: {
    routes: [],
  },

  react: {
    components: [],
  },

  mongoose: {
    models: [],
  },
  };

  const node: GraphNode = {
    document,
    symbols: new SymbolTable(),
    entities: [],
    
  };

  return {
    node,
    imports: [],
    references: [],
  };
}

const nodes: ResolvedNode[] = [
  createResolvedNode("src/App.tsx", ["default"]),
  createResolvedNode("src/Button.tsx", ["default"]),
];

const analyzer = new Analyzer(nodes);

console.log("=== Components ===");
console.log(analyzer.components.getComponents());

console.log();

console.log("=== Dependency Roots ===");
console.log(analyzer.dependencies.findRootNodes());

console.log();

console.log("Analyzer facade test passed.");