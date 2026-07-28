// packages/core/src/analyzer/analyzers/componentAnalyzer.ts

import { RepositoryIntelligence } from "../../intelligence/index.js";
import type { ComponentInfo } from "../types.js";

export class ComponentAnalyzer {
    constructor(
        private readonly intelligence: RepositoryIntelligence,
    ) {}

    getComponents(): ComponentInfo[] {
        return this.intelligence
            .findEntitiesByType("component")
            .map(component => ({
                name: component.name,
                path: component.file,
            }));
    }
}