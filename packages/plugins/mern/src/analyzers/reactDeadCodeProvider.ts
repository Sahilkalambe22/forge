// path: packages\plugins\mern\src\analyzers\reactDeadCodeProvider.ts

import type { DeadCodeProvider } from "../../../../core/src/analyzer/index.js";
import type { ReactComponentEntity } from "../entities/component.js";

export const reactDeadCodeProvider: DeadCodeProvider = {
    isCandidate(entity) {
        if (entity.type !== "component") {
            return false;
        }

        const component = entity as ReactComponentEntity;

        return component.exported === false;
    },
};