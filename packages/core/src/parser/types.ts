// path: packages/core/src/parser/types.ts

import type { SourceFile } from "../shared/types.js";
import type { File } from "@babel/types";

export type Language =
  | "javascript"
  | "typescript"
  | "jsx"
  | "tsx"
  | "json"
  | "markdown"
  | "yaml"
  | "text"
  | "unknown";


export interface ExpressRouteMetadata {
  method: string;
  path: string;
  handler: string;
}

export interface ExpressMetadata {
  routes: ExpressRouteMetadata[];
}

export interface ReactComponentMetadata {
  name: string;

  kind:
    | "function"
    | "arrow"
    | "class";

  exported: boolean;

  defaultExport: boolean;
}

export interface ReactMetadata {
  components: ReactComponentMetadata[];
}

export interface MongooseModelMetadata {
  name: string;
}

export interface MongooseMetadata {
  models: MongooseModelMetadata[];
}

export interface Document {
  file: SourceFile;
  content: string;
  language: Language;
}



export interface ParsedDocument extends Document {
  ast: File;
  imports: ImportMetadata[];
  exports: ExportMetadata[];

  express: ExpressMetadata;
  react: ReactMetadata;
  mongoose: MongooseMetadata;
} 

export interface ImportSpecifierMetadata {
  type: "default" | "named" | "namespace";
  imported: string;
  local: string;
}

export interface ImportMetadata {
  source: string;
  isSideEffectOnly: boolean;
  specifiers: ImportSpecifierMetadata[];
}

export interface ExportMetadata {
  type: "default" | "named" | "namespace";
  exported: string;
  local?: string;
  source?: string;
}