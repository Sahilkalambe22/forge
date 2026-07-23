// path: packages/core/src/parser/extractors/exports.ts

import type {
  File,
  Declaration,
  VariableDeclaration,
} from "@babel/types";

import { traverse } from "../ast/traverse.js";
import type { ExportMetadata } from "../types.js";

function getDeclarationName(
  declaration: Declaration,
): string | undefined {
  switch (declaration.type) {
    case "FunctionDeclaration":
    case "ClassDeclaration":
    case "TSInterfaceDeclaration":
    case "TSTypeAliasDeclaration":
    case "TSEnumDeclaration":
      return declaration.id?.name;

    default:
      return undefined;
  }
}

function addVariableExports(
  declaration: VariableDeclaration,
  exports: ExportMetadata[],
): void {
  for (const declarator of declaration.declarations) {
    if (declarator.id.type !== "Identifier") {
      continue;
    }

    exports.push({
      type: "named",
      exported: declarator.id.name,
      local: declarator.id.name,
    });
  }
}

export function analyzeExports(ast: File): ExportMetadata[] {
  const exports: ExportMetadata[] = [];

  traverse(ast, {
    ExportNamedDeclaration(path) {
      const { declaration, specifiers, source } = path.node;

      if (declaration) {
        if (declaration.type === "VariableDeclaration") {
          addVariableExports(declaration, exports);
        } else {
          const name = getDeclarationName(declaration);

          if (name) {
            exports.push({
              type: "named",
              exported: name,
              local: name,
            });
          }
        }
      }

      // export { foo }
      // export { foo as bar }
      // export { foo } from "./utils"
      for (const specifier of specifiers) {
        if (specifier.type !== "ExportSpecifier") {
          continue;
        }

        exports.push({
          type: "named",
          exported:
            specifier.exported.type === "Identifier"
              ? specifier.exported.name
              : specifier.exported.value,
          local: specifier.local.name,
          source: source?.value,
        });
      }
    },

    ExportDefaultDeclaration(path) {
      const declaration = path.node.declaration;

      let local: string | undefined;

      if (declaration.type === "Identifier") {
        local = declaration.name;
      } else if (
        (declaration.type === "FunctionDeclaration" ||
          declaration.type === "ClassDeclaration") &&
        declaration.id
      ) {
        local = declaration.id.name;
      }

      exports.push({
        type: "default",
        exported: "default",
        local,
      });
    },

    ExportAllDeclaration(path) {
      exports.push({
        type: "namespace",
        exported: "*",
        source: path.node.source.value,
      });
    },
  });

  return exports;
}