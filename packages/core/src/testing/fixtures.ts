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
import {
  componentEntityId,
} from "../graph/utils.js";
import type {
  ComponentEntity,
} from "../graph/entities/index.js";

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
    language?: ParsedDocument["language"];
    imports?: ImportMetadata[];
    exports?: ParsedDocument["exports"];
  },
): ParsedDocument {
  const file = createSourceFile(path);

  return {
    file,
    content: "",
    language: options?.language ?? "tsx",
    ast: {} as File,

    imports: options?.imports ?? [],
    exports: options?.exports ?? [],

    express: {
      routes: [],
    },

    react: {
      components: [],
    },

    mongoose: {
      models: [],
    },
  };
}

export function createGraphNode(
  path: string,
  options?: {
    language?: ParsedDocument["language"];
    imports?: ImportMetadata[];
    exports?: ParsedDocument["exports"];
    entities?: RepositoryEntity[];
  },
): GraphNode {
  return {
    document: createParsedDocument(path, {
      language: options?.language,
      imports: options?.imports,
      exports: options?.exports,
    }),
    symbols: new SymbolTable(),
    entities: options?.entities ?? [],
  };
}

export function createResolvedNode(
  path: string,
  options?: {
    language?: ParsedDocument["language"];
    imports?: ImportMetadata[];
    exports?: ParsedDocument["exports"];
  },
): ResolvedNode {
  return {
    node: createGraphNode(path, options),
    imports: [],
    references: [],
  };
}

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