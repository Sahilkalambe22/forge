// path: packages/core/src/indexer/fileCollector.ts


import { readdir, stat } from "node:fs/promises";
import path from "node:path";

import { shouldIgnore } from "./ignore.js";
import type { SourceFile } from "../shared/index.js";
import { normalizePath } from "../shared/index.js";
import type { RepositoryFileOverlay } from "../shared/types.js";

function resolveOverlayPath(
    root: string,
    filePath: string,
): string {
    const rootPath = path.resolve(root);
    const resolvedPath = path.resolve(filePath);
    const relativePath = path.relative(rootPath, resolvedPath);

    if (
        !relativePath ||
        relativePath === ".." ||
        relativePath.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relativePath)
    ) {
        throw new Error(
            `Overlay path is outside the repository or targets its root: ${filePath}`,
        );
    }

    return normalizePath(resolvedPath);
}

export async function collectFiles(
    root: string,
    overlay?: RepositoryFileOverlay,
): Promise<SourceFile[]> {
    const rootPath = path.resolve(root);
    const files: SourceFile[] = [];

    async function walk(directory: string): Promise<void> {
        const entries = await readdir(directory, {
            withFileTypes: true,
        });

        for (const entry of entries) {
            const fullPath = normalizePath(
                path.join(directory, entry.name),
            );

            if (shouldIgnore(fullPath)) {
                continue;
            }

            if (entry.isDirectory()) {
                await walk(fullPath);
                continue;
            }

            const file = await stat(fullPath);

            files.push({
                path: fullPath,
                extension: path.extname(fullPath),
                relativePath: normalizePath(
                    path.relative(rootPath, fullPath),
                ),
                size: file.size,
            });
        }
    }

    await walk(rootPath);

    if (!overlay) {
        return files;
    }

    const existingPaths = new Set(
        files.map(file => file.path),
    );
    const overlayPaths = new Set<string>();

    for (const [filePath, content] of overlay) {
        const normalizedPath = resolveOverlayPath(
            rootPath,
            filePath,
        );

        if (overlayPaths.has(normalizedPath)) {
            throw new Error(
                `Duplicate overlay path: ${normalizedPath}`,
            );
        }

        overlayPaths.add(normalizedPath);

        if (shouldIgnore(normalizedPath)) {
            continue;
        }

        if (content === null) {
            const index = files.findIndex(
                file => file.path === normalizedPath,
            );

            if (index !== -1) {
                files.splice(index, 1);
                existingPaths.delete(normalizedPath);
            }

            continue;
        }

        if (existingPaths.has(normalizedPath)) {
            const file = files.find(
                item => item.path === normalizedPath,
            );

            if (file) {
                file.size = Buffer.byteLength(content, "utf8");
            }

            continue;
        }

        files.push({
            path: normalizedPath,
            extension: path.extname(normalizedPath),
            relativePath: normalizePath(
                path.relative(rootPath, normalizedPath),
            ),
            size: Buffer.byteLength(content, "utf8"),
        });

        existingPaths.add(normalizedPath);
    }

    return files;
}