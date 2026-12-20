// path: packages/core/src/scanner/packageScanner.ts

import { readFile } from "node:fs/promises";
import path from "node:path";

import type {
    RepositoryInfo,
    PackageManifest,
    SourceFile,
} from "../shared/types.js";

export async function scanPackageJson(
    root: string,
    sourceFiles: readonly SourceFile[] = [],
): Promise<RepositoryInfo> {
    const packageJsonPath = path.join(root, "package.json");

    const content = await readFile(packageJsonPath, "utf-8");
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
            const nestedContent = await readFile(file.path, "utf-8");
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
