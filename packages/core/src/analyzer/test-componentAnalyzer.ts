import { createResolvedNode } from "../testing/index.js";
import { ComponentAnalyzer } from "./analyzers/componentAnalyzer.js";

const nodes = [
  createResolvedNode("src/App.tsx", {
    exports: [
      {
        type: "named",
        exported: "default",
        local: "default",
      },
    ],
  }),

  createResolvedNode("src/components/Button.tsx", {
    exports: [
      {
        type: "named",
        exported: "default",
        local: "default",
      },
    ],
  }),

  createResolvedNode("src/utils/helpers.ts"),
];

const analyzer = new ComponentAnalyzer(nodes);

console.log(analyzer.getComponents());