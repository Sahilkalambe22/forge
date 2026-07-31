// path: packages/core/src/parser/analyzers/express/visitor.ts

import traverse from "@babel/traverse";
import * as t from "@babel/types";

import type { ExpressRouteMetadata } from "../../../../../core/src/parser/types.js";

import {
  getIdentifier,
  getStringLiteral,
  isExpressObject,
  isHttpMethod,
} from "./helpers.js";

export function visitExpressRoutes(
  ast: t.File,
): ExpressRouteMetadata[] {
  const routes: ExpressRouteMetadata[] = [];

  traverse(ast, {
    CallExpression(path) {
      const callee = path.node.callee;

      if (!t.isMemberExpression(callee)) {
        return;
      }

      if (!isExpressObject(callee.object)) {
        return;
      }

      if (!isHttpMethod(callee.property)) {
        return;
      }

      const args = path.node.arguments;

      if (args.length < 2) {
        return;
      }

      const routePath = getStringLiteral(args[0]);

      if (routePath === null) {
        return;
      }

      const handler = getIdentifier(args[1]);

      if (handler === null) {
        return;
      }

      routes.push({
        method: callee.property.name.toUpperCase(),
        path: routePath,
        handler,
      });
    },
  });

  return routes;
}