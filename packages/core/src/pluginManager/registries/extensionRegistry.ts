// path: packages\core\src\pluginManager\registries\extensionRegistry.ts

import { ParserRegistry } from "./parserRegistry.js";
import { EntityBuilderRegistry } from "./entityBuilderRegistry.js";
import { AnalyzerRegistry } from "./analyzerRegistry.js";

export class ExtensionRegistry {

    readonly parsers = new ParserRegistry();

    readonly entityBuilders = new EntityBuilderRegistry();

    readonly analyzers = new AnalyzerRegistry();

    clear(): void {

        this.parsers.clear();
        this.entityBuilders.clear();
        this.analyzers.clear();

    }

}