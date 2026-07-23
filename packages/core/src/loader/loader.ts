// path: packages/core/src/loader/loader.ts

import { readFile } from "node:fs/promises";

import { detectLanguage } from "./language.js";

import type {
  Document,
} from "../parser/types.js";

import type {
  SourceFile,
} from "../shared/types.js";

export async function loadDocument(
  file: SourceFile,
): Promise<Document> {
  const content = await readFile(
    file.path,
    "utf8",
  );

  return {
    file,
    content,
    language: detectLanguage(file.path),
  };
}