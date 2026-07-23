// path: packages/core/src/parser/languageDetector.ts

import path from "node:path";
import type { Language } from "./types.js";

export function detectLanguage(filePath: string): Language {
  switch (path.extname(filePath)) {
    case ".js":
      return "javascript";

    case ".jsx":
      return "jsx";

    case ".ts":
      return "typescript";

    case ".tsx":
      return "tsx";

    default:
      return "unknown";
  }
}