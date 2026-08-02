// path: packages\core\src\analyzer\types.ts

export type DiagnosticSeverity =
    | "info"
    | "warning"
    | "error";

export interface Diagnostic {

    /**
     * Unique identifier.
     * Example:
     *  - dead-code
     *  - dependency-cycle
     *  - architecture-violation
     */
    readonly id: string;

    /**
     * Severity of the issue.
     */
    readonly severity: DiagnosticSeverity;

    /**
     * Human-readable message.
     */
    readonly message: string;

    /**
     * Primary file related to the diagnostic.
     */
    readonly file?: string;

    /**
     * Primary entity related to the diagnostic.
     */
    readonly entityId?: string;

    /**
     * Additional files involved in the diagnostic.
     * Example:
     *  - Dependency cycles
     *  - Layer violations
     */
    readonly relatedFiles?: readonly string[];

    /**
     * Additional entities involved in the diagnostic.
     */
    readonly relatedEntities?: readonly string[];

}