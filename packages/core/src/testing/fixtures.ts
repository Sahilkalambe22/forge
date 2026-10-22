// path: packages/core/src/testing/fixtures.ts

import type { File } from "@babel/types";

import type { GraphNode, RepositoryEntity } from "../graph/types.js";
import type {
  ParsedDocument,
} from "../parser/types.js";
import { Resolver } from "../resolver/index.js";
import type { SourceFile } from "../shared/types.js";
import type { Document } from "../parser/types.js";
import { buildSymbols } from "../symbols/index.js";
import { buildReferences } from "../references/index.js";
import { parseDocument } from "../parser/index.js";
import { entityId } from "../graph/utils.js";
import { RepositoryGraph } from "../graph/index.js";
import { RepositoryIntelligence } from "../intelligence/index.js";
import { Project } from "../project/index.js";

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
  const document = createParsedDocument(
    path,
    {
      content: options?.content,
      language: options?.language,
    },
  );

  return {
    document,

    symbols: buildSymbols(document),

    references: buildReferences(document),

    entities: options?.entities ?? [],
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
  overrides: Partial<RepositoryEntity> = {},
): RepositoryEntity {
  const file = overrides.file ?? "src/App.tsx";
  const name = overrides.name ?? "App";

  return {
    id: entityId(`test-component:${file}#${name}`),

    type: "component",

    name,

    file,

    ...overrides,
  };
}

export function createRepositoryGraph(
  nodes: GraphNode[],
): RepositoryGraph {
  const graph = new RepositoryGraph("repo");

  for (const node of nodes) {
    graph.addNode(node);
  }

  return graph;
}

export function createResolver(
  graph: RepositoryGraph,
): Resolver {
  return new Resolver(graph);
}

export function createRepositoryIntelligence(
  graph: RepositoryGraph,
  entryPoints: string[] = [],
): RepositoryIntelligence {

  const project =
    new Project({
      root: "repo",
      name: "test",
      packageManager: "npm",
      nodeVersion: "unknown",
      entryPoints,
      configurationFiles: [],
      metadata: {},
    });

  return new RepositoryIntelligence(
    graph,
    createResolver(graph),
    project,
  );
}