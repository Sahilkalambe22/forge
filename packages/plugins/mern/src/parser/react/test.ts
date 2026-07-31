import { parse } from "@babel/parser";

import { analyzeReact } from "./analyzer.js";

const ast = parse(
  `
function helper() {}

function Button() {}

const Card = () => {};

const foo = () => {};

class Dashboard extends React.Component {}
`,
  {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  },
);

const result = analyzeReact(ast);

console.log(result);

console.assert(
  result.components.length === 3,
);

console.assert(
  result.components[0].name === "Button",
);

console.assert(
  result.components[1].name === "Card",
);

console.assert(
  result.components[2].name === "Dashboard",
);

console.log("✓ React analyzer passed");