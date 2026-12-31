// path: packages/core/src/scanner/packageScanner.ts

import { readFile } from "node:fs/promises";
import path from "node:path";

import type {
    RepositoryInfo,
    PackageManifest,
    SourceFile,
} from "../shared/types.js";
import type { RepositoryFileOverlay } from "../shared/types.js";
import { normalizePath } from "../shared/index.js";

export async function scanPackageJson(
    root: string,
    sourceFiles: readonly SourceFile[] = [],
    overlay?: RepositoryFileOverlay,
): Promise<RepositoryInfo> {
    const packageJsonPath = normalizePath(
        path.join(root, "package.json"),
    );

    const hasVirtualManifest = overlay?.has(packageJsonPath) ?? false;

    if (hasVirtualManifest && overlay?.get(packageJsonPath) === null) {
        throw new Error(
            "Cannot scan repository: root package.json is deleted in the virtual overlay.",
        );
    }

    const content = hasVirtualManifest
        ? overlay!.get(packageJsonPath)!
        : await readFile(packageJsonPath, "utf-8");

    const pkg = JSON.parse(content);

    const packageFiles = sourceFiles.filter(
        file => file.relativePath === "package.json" ||
            file.relativePath.endsWith("/package.json"),
    );

    const packageManifests: PackageManifest[] = [];

    for (const file of packageFiles) {
        let manifest: Record<string, unknown>;

        if (file.relativePath === "package.json") {
            manifest = pkg;
        } else {
            const filePath = normalizePath(file.path);
            const hasVirtualManifest = overlay?.has(filePath) ?? false;

            if (hasVirtualManifest && overlay?.get(filePath) === null) {
                throw new Error(
                    `Cannot scan repository: ${file.relativePath} is deleted in the virtual overlay.`,
                );
            }

            const nestedContent = hasVirtualManifest
                ? overlay!.get(filePath)!
                : await readFile(filePath, "utf-8");

            manifest = JSON.parse(nestedContent);
        }

        packageManifests.push({
            relativePath: file.relativePath,
            main:
                typeof manifest.main === "string"
                    ? manifest.main
                    : undefined,
        });
    }

    return {
        name: pkg.name ?? "unknown",
        root,
        packageManager: "npm",
        nodeVersion: process.version,
        dependencies: pkg.dependencies ?? {},
        devDependencies: pkg.devDependencies ?? {},
        packageManifests,
    };
}
