// path: packages\core\src\project\registry.ts

import type {
    ProjectDetector,
} from "./detector.js";

export class ProjectDetectorRegistry {

    private readonly detectors: ProjectDetector[] = [];

    register(
        detector: ProjectDetector,
    ): void {

        this.detectors.push(detector);

    }

    getDetectors(): readonly ProjectDetector[] {

        return this.detectors;

    }

    clear(): void {

        this.detectors.length = 0;

    }

}