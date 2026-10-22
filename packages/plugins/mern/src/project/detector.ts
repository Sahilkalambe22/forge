// path: packages\plugins\mern\src\project\detector.ts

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

        const entryPoints = ENTRY_POINT_CANDIDATES.filter(candidate =>
            context.graph.getNodes().some(
                node => node.document.file.relativePath === candidate,
            ),
        );


        return {
            entryPoints,
            metadata: {
                frameworks,
            },
        };
    },
};
