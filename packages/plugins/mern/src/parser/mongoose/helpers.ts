// path: packages\plugins\mern\src\parser\mongoose\helpers.ts

import * as t from "@babel/types";

import { MONGOOSE_MODEL_FUNCTIONS } from "./constants.js";

export function isModelFunction(
  node: t.Node,
): node is t.Identifier {
  return (
    t.isIdentifier(node) &&
    MONGOOSE_MODEL_FUNCTIONS.has(node.name)
  );
}

export function getStringLiteral(
  node: t.Node,
): string | null {
  return t.isStringLiteral(node)
    ? node.value
    : null;
}