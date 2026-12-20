// path: packages/core/src/parser/types.ts

import type { SourceFile } from "../shared/types.js";
import type { File } from "@babel/types";
import type { Language } from "../shared/language.js";
export type { Language };

export interface Document {
  file: SourceFile;
  content: string;
  language: Language;
}



export interface ParsedDocument extends Document {
  ast: File;

  imports: ImportMetadata[];
  exports: ExportMetadata[];

  metadata: Record<string, unknown>;
}

export interface ImportSpecifierMetadata {
  type: "default" | "named" | "namespace";
  imported: string;
  local: string;
}

export type ImportKind =
    | "static"
    | "dynamic"
    | "commonjs";

export interface ImportMetadata {
    source: string;
    kind: ImportKind;
    isSideEffectOnly: boolean;
    specifiers: ImportSpecifierMetadata[];
}

export interface ExportMetadata {
  type: "default" | "named" | "namespace";
  exported: string;
  local?: string;
  source?: string;
}