// path: packages\plugins\mern\src\parser\react\visitor.ts

import traverse, { NodePath } from "@babel/traverse";
import * as t from "@babel/types";

import type { ReactComponentMetadata } from "../../parser/types.js";

import { isComponentName } from "./helpers.js";


function getExportInfo(
  path: NodePath,
  name: string,
) {
  let current: NodePath | null = path;

  // Handle declarations directly wrapped in export statements.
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

  // Handle separately declared and subsequently exported components.
  const program = path.findParent(parent => parent.isProgram());

  if (!program?.isProgram()) {
    return {
      exported: false,
      defaultExport: false,
    };
  }

  for (const statement of program.node.body) {
    if (statement.type === "ExportDefaultDeclaration") {
      const declaration = statement.declaration;

      if (
        declaration.type === "Identifier" &&
        declaration.name === name
      ) {
        return {
          exported: true,
          defaultExport: true,
        };
      }
    }

    if (statement.type !== "ExportNamedDeclaration") {
      continue;
    }

    if (statement.declaration?.type === "VariableDeclaration") {
      const found = statement.declaration.declarations.some(
        declaration =>
          declaration.id.type === "Identifier" &&
          declaration.id.name === name,
      );

      if (found) {
        return {
          exported: true,
          defaultExport: false,
        };
      }
    }

    if (
      statement.declaration &&
      "id" in statement.declaration &&
      statement.declaration.id?.type === "Identifier" &&
      statement.declaration.id.name === name
    ) {
      return { exported: true, defaultExport: false };
    }

    for (const specifier of statement.specifiers) {
      if (
        specifier.type === "ExportSpecifier" &&
        specifier.local.type === "Identifier" &&
        specifier.local.name === name
      ) {
        return {
          exported: true,
          defaultExport:
            specifier.exported.type === "Identifier"
              ? specifier.exported.name === "default"
              : specifier.exported.value === "default",
        };
      }
    }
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
    } = getExportInfo(path, name);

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