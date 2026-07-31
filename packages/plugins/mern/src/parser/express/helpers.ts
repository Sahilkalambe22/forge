// path: packages/core/src/parser/analyzers/express/helpers.ts

import * as t from "@babel/types";

import {
  EXPRESS_OBJECTS,
  HTTP_METHODS,
} from "./constants.js";

export function isExpressObject(node: t.Node): node is t.Identifier {
  return (
    t.isIdentifier(node) &&
    EXPRESS_OBJECTS.has(node.name)
  );
}

export function isHttpMethod(node: t.Node): node is t.Identifier {
  return (
    t.isIdentifier(node) &&
    HTTP_METHODS.has(node.name)
  );
}

export function getStringLiteral(
  node: t.Node,
): string | null {
  return t.isStringLiteral(node)
    ? node.value
    : null;
}

export function getIdentifier(
  node: t.Node,
): string | null {
  return t.isIdentifier(node)
    ? node.name
    : null;
}