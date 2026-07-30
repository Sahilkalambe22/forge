// path: packages\plugin\src\types\repository.ts

export interface RepositoryContext {
    /**
     * Detected frameworks.
     * Example:
     * ["react", "express", "mongoose"]
     */
    readonly frameworks: readonly string[];

    /**
     * Languages present in the repository.
     * Example:
     * ["typescript", "javascript"]
     */
    readonly languages: readonly string[];
}