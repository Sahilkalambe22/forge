// path: packages\plugins\mern\src\parser\react\analyzer.ts

import * as t from "@babel/types";

import type { ReactMetadata } from "../../parser/types.js";

import {
  visitReactComponents,
} from "./visitor.js";

export function analyzeReact(
  ast: t.File,
): ReactMetadata {

  return {
    components:
      visitReactComponents(ast),
  };
}