// path: packages/core/src/parser/analyzers/react/visitor.ts

import traverse, { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

import type { ReactComponentMetadata } from "../../../../../core/src/parser/types.js";

import { isComponentName } from "./helpers.js";

function getExportInfo(path: NodePath) {
  let current: NodePath | null = path;

  while (current) {
    if (current.isExportDefaultDeclaration()) {
      return {
        exported: true,
        defaultExport: true,
      };
    }

    if (current.isExportNamedDeclaration()) {
      return {
        exported: true,
        defaultExport: false,
      };
    }

    current = current.parentPath;
  }

  return {
    exported: false,
    defaultExport: false,
  };
}

export function visitReactComponents(
  ast: t.File,
): ReactComponentMetadata[] {
  const components: ReactComponentMetadata[] = [];

  const addComponent = (
    path: NodePath<
      t.FunctionDeclaration |
      t.VariableDeclarator |
      t.ClassDeclaration
    >,
    name: string,
    kind: ReactComponentMetadata["kind"],
  ) => {
    if (!isComponentName(name)) {
      return;
    }

    const {
    exported,
    defaultExport,
    } = getExportInfo(path);

    components.push({
      name,
      kind,
      exported,
      defaultExport,
    });
  };

  traverse(ast, {
    FunctionDeclaration(path) {
      const name = path.node.id?.name;

      if (!name) {
        return;
      }

      addComponent(path, name, "function");
    },

    VariableDeclarator(path) {
      if (!t.isIdentifier(path.node.id)) {
        return;
      }

      if (!t.isArrowFunctionExpression(path.node.init)) {
        return;
      }

      const name = path.node.id.name;

      addComponent(path, name, "arrow");
    },

    ClassDeclaration(path) {
      const name = path.node.id?.name;

      if (!name) {
        return;
      }

      addComponent(path, name, "class");
    },
  });

  return components;
}