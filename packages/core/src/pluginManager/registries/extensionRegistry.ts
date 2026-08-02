// path: packages\core\src\pluginManager\registries\extensionRegistry.ts

import { ParserRegistry } from "./parserRegistry.js";
import { EntityBuilderRegistry } from "./entityBuilderRegistry.js";

export class ExtensionRegistry {

    readonly parsers = new ParserRegistry();

    readonly entityBuilders = new EntityBuilderRegistry();

    clear(): void {

        this.parsers.clear();
        this.entityBuilders.clear();

    }

}