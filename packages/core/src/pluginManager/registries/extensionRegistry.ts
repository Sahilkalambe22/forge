// path: packages\core\src\pluginManager\registries\extensionRegistry.ts

import { ParserRegistry } from "./parserRegistry.js";
import { EntityBuilderRegistry } from "./entityBuilderRegistry.js";
import { AnalyzerRegistry } from "./analyzerRegistry.js";
import { ProjectDetectorRegistry } from "../../project/index.js";
import { RelationshipBuilderRegistry } from "./relationshipBuilderRegistry.js";
import { RenameHandlerRegistry } from "./renameHandlerRegistry.js";
import { ExecutorRegistry } from "./executorRegistry.js";
import { PlannerRegistry } from "./plannerRegistry.js";
import { SymbolUsageProviderRegistry } from "./symbolUsageProviderRegistry.js";
import { DeadCodeProviderRegistry } from "./deadCodeProviderRegistry.js";


export class ExtensionRegistry {

    readonly parsers = new ParserRegistry();

    readonly entityBuilders = new EntityBuilderRegistry();
    
    readonly relationshipBuilders = new RelationshipBuilderRegistry();

    readonly analyzers = new AnalyzerRegistry();

    readonly projectDetectors = new ProjectDetectorRegistry();
    readonly renameHandlers = new RenameHandlerRegistry();
    readonly executors = new ExecutorRegistry();
    readonly planners = new PlannerRegistry();
    readonly symbolUsageProviders = new SymbolUsageProviderRegistry();
    readonly deadCodeProviders = new DeadCodeProviderRegistry();

    
    clear(): void {

        this.parsers.clear();
        this.entityBuilders.clear();
        this.relationshipBuilders.clear();
        this.analyzers.clear();
        this.projectDetectors.clear();
        this.renameHandlers.clear();
        this.executors.clear();
        this.planners.clear();
        this.symbolUsageProviders.clear();
        this.deadCodeProviders.clear();
    }

}
