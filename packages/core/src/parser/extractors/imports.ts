// path: packages/core/src/parser/extractors/imports.ts

import type { File } from "@babel/types";

import { traverse } from "../ast/traverse.js";
import type {
  ImportMetadata,
  ImportSpecifierMetadata,
} from "../types.js";

export function analyzeImports(ast: File): ImportMetadata[] {
  const imports: ImportMetadata[] = [];

  traverse(ast, {
    ImportDeclaration(path) {
      const metadata: ImportMetadata = {
        source: path.node.source.value,
        isSideEffectOnly: path.node.specifiers.length === 0,
        specifiers: [],
      };

      for (const specifier of path.node.specifiers) {
        let importSpecifier: ImportSpecifierMetadata;

        switch (specifier.type) {
          case "ImportDefaultSpecifier":
            importSpecifier = {
              type: "default",
              imported: "default",
              local: specifier.local.name,
            };
            break;

          case "ImportSpecifier":
            importSpecifier = {
              type: "named",
              imported:
                specifier.imported.type === "Identifier"
                  ? specifier.imported.name
                  : specifier.imported.value,
              local: specifier.local.name,
            };
            break;

          case "ImportNamespaceSpecifier":
            importSpecifier = {
              type: "namespace",
              imported: "*",
              local: specifier.local.name,
            };
            break;

          default:
            continue;
        }

        metadata.specifiers.push(importSpecifier);
      }

      imports.push(metadata);
    },
  });

  return imports;
}