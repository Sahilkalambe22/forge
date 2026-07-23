// path: packages/core/src/parser/analyzers/express/test.ts

import { parse } from "@babel/parser";

import { analyzeExpress } from "./analyzer.js";

const ast = parse(
  `
app.get("/users", getUsers);

router.post("/login", loginUser);

console.log("hello");
`,
  {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  },
);

const result = analyzeExpress(ast);

console.log(result);

console.assert(
  result.routes.length === 2,
  "Should detect two routes",
);

console.assert(
  result.routes[0].method === "GET",
);

console.assert(
  result.routes[0].path === "/users",
);

console.assert(
  result.routes[0].handler === "getUsers",
);

console.assert(
  result.routes[1].method === "POST",
);

console.assert(
  result.routes[1].path === "/login",
);

console.assert(
  result.routes[1].handler === "loginUser",
);

console.log("✓ Express analyzer passed");