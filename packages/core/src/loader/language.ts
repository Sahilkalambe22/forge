// path: packages/core/src/loader/language.ts

import path from "node:path";

import type { Language } from "../shared/language.js";

const LANGUAGE_MAP: Record<string, Language> = {
    ".ts": "typescript",
    ".tsx": "tsx",
    ".js": "javascript",
    ".jsx": "jsx",
    ".json": "json",
    ".md": "markdown",
    ".yaml": "yaml",
    ".yml": "yaml",
    ".txt": "text",
};

export function detectLanguage(filePath: string): Language {
    return LANGUAGE_MAP[path.extname(filePath)] ?? "unknown";
}