// packages/core/src/analyzer/types.ts

export interface DependencyInfo {
    path: string;
    dependencies: string[];
    dependents: string[];
}

export interface ComponentInfo {
    name: string;
    path: string;
}