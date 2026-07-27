// path: packages/core/src/testing/fixtures.ts

import type { File } from "@babel/types";

import type { GraphNode, RepositoryEntity } from "../graph/types.js";
import type {
  ImportMetadata,
  ParsedDocument,
} from "../parser/types.js";
import type { ResolvedNode } from "../resolver/types.js";
import type { SourceFile } from "../shared/types.js";
import type { Document } from "../parser/types.js";
import { SymbolTable } from "../symbols/index.js";
import { parseDocument } from "../parser/index.js";
import {
  componentEntityId,
} from "../graph/utils.js";
import type {
  ComponentEntity,
} from "../graph/entities/index.js";
import { ReferenceTable } from "../references/index.js";

export function createSourceFile(path: string): SourceFile {
  return {
    path,
    extension: path.slice(path.lastIndexOf(".")),
    relativePath: path,
    size: 0,
  };
}


export function createParsedDocument(
    path: string,
    options?: {
        content?: string;
        language?: ParsedDocument["language"];
    },
): ParsedDocument {

    const content =
        options?.content ?? "";

    const document = parseDocument({
        file: createSourceFile(path),
        content,
        language: options?.language ?? "typescript",
    });

    if (!document) {
        throw new Error(
            `Failed to parse ${path}`,
        );
    }

    return document;
}

export function createGraphNode(
    path: string,
    options?: {
        content?: string;
        language?: ParsedDocument["language"];
        entities?: RepositoryEntity[];
    },
): GraphNode {
    return {
        document: createParsedDocument(path, {
            content: options?.content,
            language: options?.language,
        }),

        symbols: new SymbolTable(),

        references: new ReferenceTable(),

        entities: options?.entities ?? [],
    };
}

// export function createResolvedNode(
//     path: string,
//     options?: {
//         content?: string;
//         language?: ParsedDocument["language"];
//         entities?: RepositoryEntity[];
//     },
// ): ResolvedNode {
//     return {
//         node: createGraphNode(path, {
//             content: options?.content,
//             language: options?.language,
//             entities: options?.entities,
//         }),
//         imports: [],
//         references: [],
//     };
// }

export function createDocument(
  path: string,
  content = "",
  language: Document["language"] = "typescript",
): Document {
  return {
    file: createSourceFile(path),
    content,
    language,
  };
}


export function createComponentEntity(
  overrides: Partial<ComponentEntity> = {},
): ComponentEntity {
  const file = overrides.file ?? "src/App.tsx";
  const name = overrides.name ?? "App";

  return {
    id: componentEntityId(file, name),

    type: "component",

    name,

    file,

    kind: "function",

    exported: true,

    defaultExport: true,

    ...overrides,
  };
}