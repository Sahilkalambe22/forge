// path: packages/core/src/resolver/pathResolver.ts

import path from "node:path";
import { normalizePath } from "../shared/index.js";

/**
 * Returns true if the import points to another file
 * inside the repository.
 */
export function isRelativeImport(
  source: string,
): boolean {
  return (
    source.startsWith("./") ||
    source.startsWith("../")
  );
}

/**
 * Resolves an import relative to the importing file.
 */
export function resolveImportPath(
  importer: string,
  importSource: string,
): string {
  const directory = path.dirname(importer);

  return normalizePath(
  path.join(directory, importSource),
  );
}

/**
 * Removes the file extension.
 */
export function removeExtension(
  filePath: string,
): string {
  const extension = path.extname(filePath);

  return extension
    ? filePath.slice(0, -extension.length)
    : filePath;
}
