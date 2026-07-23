// path: packages/core/src/parser/analyzers/mongoose/visitor.ts

import traverse from "@babel/traverse";
import * as t from "@babel/types";

import type {
  MongooseModelMetadata,
} from "../../types.js";

import {
  getStringLiteral,
  isModelFunction,
} from "./helpers.js";

export function visitModels(
  ast: t.File,
): MongooseModelMetadata[] {

  const models: MongooseModelMetadata[] = [];

  traverse(ast, {
    CallExpression(path) {
      const callee = path.node.callee;

      // model(...)
      if (t.isIdentifier(callee)) {
        if (!isModelFunction(callee)) {
          return;
        }

        const name = getStringLiteral(
          path.node.arguments[0],
        );

        if (!name) {
          return;
        }

        models.push({ name });

        return;
      }

      // mongoose.model(...)
      if (
        t.isMemberExpression(callee) &&
        t.isIdentifier(callee.object) &&
        callee.object.name === "mongoose" &&
        t.isIdentifier(callee.property) &&
        callee.property.name === "model"
      ) {
        const name = getStringLiteral(
          path.node.arguments[0],
        );

        if (!name) {
          return;
        }

        models.push({ name });
      }
    },
  });

  return models;
}