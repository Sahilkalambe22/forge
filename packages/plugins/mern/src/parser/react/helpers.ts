// path: packages/core/src/parser/analyzers/react/helpers.ts

import * as t from "@babel/types";

import { REACT_COMPONENT_NAME } from "./constants.js";

export function isComponentName(
  name: string,
): boolean {
  return REACT_COMPONENT_NAME.test(name);
}

export function getIdentifier(
  node: t.Node,
): string | null {
  return t.isIdentifier(node)
    ? node.name
    : null;
}