// path: packages\Plugins\mern\src\parser\express\analyzer.ts

import * as t from "@babel/types";

import type { ExpressMetadata } from "../../parser/types.js";

import { visitExpressRoutes } from "./visitor.js";

export function analyzeExpress(
  ast: t.File,
): ExpressMetadata {
  return {
    routes: visitExpressRoutes(ast),
  };
}