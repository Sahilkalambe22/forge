// path: packages/core/src/loader/language.ts

import path from "node:path";

import type { Language } from "../parser/types.js";

export function detectLanguage(
  filePath: string,
): Language {
  const extension = path.extname(filePath);

  switch (extension) {
    case ".ts":
      return "typescript";

    case ".tsx":
      return "tsx";

    case ".js":
      return "javascript";

    case ".jsx":
      return "jsx";

    case ".json":
      return "json";
    
    case ".md":
      return "markdown";

    case ".yaml":
    case ".yml":
      return "yaml";

    case ".txt":
      return "text";

    default:
      return "unknown";
  }
}