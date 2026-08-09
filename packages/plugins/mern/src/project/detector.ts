// path: packages\plugins\mern\src\project\detector.ts

import type {
    ProjectDetector,
} from "../../../../core/src/project/index.js";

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

        return {

            entryPoints: [
                "src/index.tsx",
            ],

            metadata: {
                frameworks,
            },

        };

    },

};