// path: packages/core/src/parser/extractors/react/analyzer.ts

import * as t from "@babel/types";

import type { ReactMetadata } from "../../../../../core/src/parser/types.js";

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