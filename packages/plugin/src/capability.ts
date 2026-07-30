// path: packages\plugin\src\capability.ts

export enum CapabilityType {
    Parser = "parser",
    EntityBuilder = "entity-builder",
    RelationshipBuilder = "relationship-builder",
    Resolver = "resolver",
    Analyzer = "analyzer",
    Operation = "operation",
    Tool = "tool",
}

/**
 * Base contract implemented by every capability.
 */
export interface ForgeCapability {
    /**
     * Globally unique identifier.
     * Example:
     * react.parser
     * react.rename-component
     */
    readonly id: string;

    /**
     * Capability category.
     */
    readonly type: CapabilityType;

    /**
     * Human-readable name.
     */
    readonly name: string;
}