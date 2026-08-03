// path: packages\core\src\project\project.ts

import type { ProjectData } from "./types.js";

export class Project {

    readonly root: string;

    readonly name: string;

    readonly packageManager: string;

    readonly nodeVersion: string;

    readonly entryPoints: readonly string[];

    readonly configurationFiles: readonly string[];

    readonly metadata: Readonly<Record<string, unknown>>;

    constructor(
        data: ProjectData,
    ) {

        this.root = data.root;

        this.name = data.name;

        this.packageManager = data.packageManager;

        this.nodeVersion = data.nodeVersion;

        this.entryPoints = [...data.entryPoints];

        this.configurationFiles = [
            ...data.configurationFiles,
        ];

        this.metadata = {
            ...data.metadata,
        };

    }

    hasEntryPoint(
        path: string,
    ): boolean {

        return this.entryPoints.includes(path);

    }

    hasConfigurationFile(
        path: string,
    ): boolean {

        return this.configurationFiles.includes(path);

    }

    getMetadata<T>(
        key: string,
    ): T | undefined {

        return this.metadata[key] as T | undefined;

    }

}