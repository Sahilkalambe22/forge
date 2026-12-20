// path: packages\plugins\mern\src\project\detector.ts

import path from "node:path";

import type {
    ProjectDetector,
} from "../../../../core/src/project/index.js";

const ENTRY_POINT_CANDIDATES = [
    "src/index.tsx",
    "src/index.ts",
    "src/main.tsx",
    "src/main.ts",
    "src/index.jsx",
    "src/index.js",
    "src/main.jsx",
    "src/main.js",
];

export const mernProjectDetector: ProjectDetector = {
    id: "mern",

    detect(context) {
        const {
            dependencies,
            devDependencies,
            packageManifests = [],
        } = context.repository;

        const allDependencies = {
            ...dependencies,
            ...devDependencies,
        };

        const frameworks: string[] = [];

        if (allDependencies.react) {
            frameworks.push("react");
        }

        if (allDependencies.express) {
            frameworks.push("express");
        }

        if (allDependencies.mongoose) {
            frameworks.push("mongoose");
        }

        const files = context.graph.getNodes();

        const entryPoints = new Set(
            ENTRY_POINT_CANDIDATES.filter(candidate =>
                files.some(
                    node =>
                        node.document.file.relativePath === candidate,
                ),
            ),
        );

        for (const manifest of packageManifests) {
            if (!manifest.main) {
                continue;
            }

            const packageDirectory =
                path.posix.dirname(manifest.relativePath);

            const mainPath = path.posix.normalize(
                path.posix.join(
                    packageDirectory === "." ? "" : packageDirectory,
                    manifest.main,
                ),
            );

            const mainFile = files.find(
                node =>
                    node.document.file.relativePath === mainPath,
            );

            if (mainFile) {
                entryPoints.add(
                    mainFile.document.file.relativePath,
                );
            }
        }

        return {
            entryPoints: [...entryPoints],
            metadata: {
                frameworks,
            },
        };
    },
};
