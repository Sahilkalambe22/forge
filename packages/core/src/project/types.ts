// path: packages\core\src\project\types.ts

export interface ProjectData {

    readonly root: string;

    readonly name: string;

    readonly packageManager: string;

    readonly nodeVersion: string;

    /**
     * Files that bootstrap the application.
     * Initially empty until project detectors populate it.
     */
    readonly entryPoints: readonly string[];

    /**
     * Project configuration files.
     * Examples:
     * tsconfig.json
     * vite.config.ts
     * next.config.js
     *
     * Core only stores paths.
     */
    readonly configurationFiles: readonly string[];

    /**
     * Plugin-specific project metadata.
     *
     * Examples:
     * mern
     * python
     * rust
     * java
     */
    readonly metadata: Readonly<Record<string, unknown>>;

}