// path: packages/core/src/loader/loader.ts

import { readFile } from "node:fs/promises";

import { detectLanguage } from "./language.js";

import type { Document } from "../parser/types.js";
import type {
    RepositoryFileOverlay,
    SourceFile,
} from "../shared/types.js";

export async function loadDocument(
    file: SourceFile,
    overlay?: RepositoryFileOverlay,
): Promise<Document> {
    const virtualContent = overlay?.get(file.path);

    if (virtualContent === null && overlay?.has(file.path)) {
        throw new Error(
            `Cannot load deleted virtual file: ${file.path}`,
        );
    }

    const content = virtualContent ??
        await readFile(file.path, "utf8");

    return {
        file,
        content,
        language: detectLanguage(file.path),
    };
}