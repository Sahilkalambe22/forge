/// path: packages\core\src\pluginManager\registry.ts

import type { ParserCapability } from "../parser/index.js";
import type { EntityBuilder } from "../graph/index.js";

export class ExtensionRegistry {

    private readonly parsers: ParserCapability[] = [];

    private readonly entityBuilders: EntityBuilder[] = [];

    registerParser(
        parser: ParserCapability,
    ): void {

        if (this.parsers.includes(parser)) {
            return;
        }

        this.parsers.push(parser);
    }

    registerEntityBuilder(
        builder: EntityBuilder,
    ): void {

        if (this.entityBuilders.includes(builder)) {
            return;
        }

        this.entityBuilders.push(builder);
    }

    getParsers(): readonly ParserCapability[] {
        return this.parsers;
    }

    getEntityBuilders(): readonly EntityBuilder[] {
        return this.entityBuilders;
    }

    clear(): void {
        this.parsers.length = 0;
        this.entityBuilders.length = 0;
    }

}