// path: packages\core\src\project\detector.ts

import type { RepositoryInfo } from "../shared/types.js";

export interface ProjectDetectionResult {

    readonly entryPoints?: readonly string[];

    readonly configurationFiles?: readonly string[];

    readonly metadata?: Readonly<Record<string, unknown>>;

}

export interface ProjectDetector {

    readonly id: string;

    detect(
        repository: RepositoryInfo,
    ): ProjectDetectionResult;
    
}