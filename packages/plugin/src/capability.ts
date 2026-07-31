// path: packages\plugin\src\capability.ts

export enum CapabilityType {
    Parser = "parser",
    Entity = "entity",
    Relationship = "relationship",
    Analyzer = "analyzer",
    Operation = "operation",
    Tool = "tool",
}

export interface ForgeCapability {
    readonly id: string;
    readonly type: CapabilityType;
    readonly name: string;
}